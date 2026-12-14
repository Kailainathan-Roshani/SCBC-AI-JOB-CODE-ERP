import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, ensureFirebaseAuth } from '../../firebase';
import { COLLECTIONS } from './collections';

const assertDbReady = async () => {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and add your VITE_FIREBASE_* project credentials.'
    );
  }
  const authRes = await ensureFirebaseAuth();
  if (!authRes.authenticated || !authRes.uid) {
    throw new Error(
      authRes.error || 'Firebase authentication is required before accessing Cloud Firestore.'
    );
  }
  return authRes.uid;
};

export const subscribeCollection = (
  collectionName,
  { orderField = 'createdAt', orderDirection = 'desc' } = {},
  onData,
  onError
) => {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  ensureFirebaseAuth().then((authRes) => {
    if (!active) return;
    if (!authRes.authenticated) {
      onData([]);
      if (onError) onError(new Error(authRes.error || 'Authentication required for Firestore access.'));
      return;
    }

    const colRef = collection(db, collectionName);
    const q = orderField ? query(colRef, orderBy(orderField, orderDirection)) : query(colRef);

    unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        onData(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() })));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  });

  return () => {
    active = false;
    unsubscribe();
  };
};

export const subscribeDocument = (collectionName, docId, onData, onError) => {
  if (!isFirebaseConfigured || !db || !docId) {
    onData(null);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  ensureFirebaseAuth().then((authRes) => {
    if (!active) return;
    if (!authRes.authenticated) {
      onData(null);
      if (onError) onError(new Error(authRes.error || 'Authentication required for Firestore access.'));
      return;
    }

    const docRef = doc(db, collectionName, docId);
    unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        onData(docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  });

  return () => {
    active = false;
    unsubscribe();
  };
};

export const fetchCollectionOnce = async (collectionName, { orderField = 'createdAt', orderDirection = 'desc' } = {}) => {
  await assertDbReady();
  const colRef = collection(db, collectionName);
  const q = orderField ? query(colRef, orderBy(orderField, orderDirection)) : query(colRef);
  const snap = await getDocs(q);
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
};

export const createRecord = async (collectionName, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  const payload = {
    ...data,
    ownerUid: data.ownerUid || uid,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(db, collectionName), payload);

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Created record in ${collectionName}`,
      recordId: docRef.id,
      actor,
      details:
        data.fullName ||
        data.applicationNo ||
        data.guaranteeNo ||
        data.referenceNo ||
        data.fileName ||
        docRef.id,
    }).catch(() => {});
  }

  return docRef.id;
};

export const updateRecord = async (collectionName, id, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  const docRef = doc(db, collectionName, id);
  await updateDoc(docRef, {
    ...data,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  });

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Updated record in ${collectionName}`,
      recordId: id,
      actor,
      details: data.fullName || data.applicationNo || data.guaranteeNo || data.status || id,
    }).catch(() => {});
  }
};

export const deleteRecord = async (collectionName, id, label = '', actor = 'System Operator') => {
  await assertDbReady();
  const docRef = doc(db, collectionName, id);
  await deleteDoc(docRef);

  if (collectionName !== COLLECTIONS.ACTIVITY_LOGS && collectionName !== COLLECTIONS.NOTIFICATIONS) {
    logActivity({
      module: collectionName,
      action: `Deleted record from ${collectionName}`,
      recordId: id,
      actor,
      details: label || id,
    }).catch(() => {});
  }
};

export const getRecordById = async (collectionName, id) => {
  await assertDbReady();
  const snap = await getDoc(doc(db, collectionName, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const upsertSettingsDoc = async (settingId, data, actor = 'System Operator') => {
  const uid = await assertDbReady();
  const docRef = doc(db, COLLECTIONS.SETTINGS, settingId);
  await setDoc(
    docRef,
    {
      ...data,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  logActivity({
    module: COLLECTIONS.SETTINGS,
    action: `Updated ${settingId} settings`,
    recordId: settingId,
    actor,
    details: `Configuration saved for ${settingId}`,
  }).catch(() => {});
};

export const logActivity = async ({ module, action, recordId = '', actor = 'System Operator', details = '' }) => {
  const uid = await assertDbReady();
  await addDoc(collection(db, COLLECTIONS.ACTIVITY_LOGS), {
    module,
    action,
    recordId,
    actor,
    details,
    ownerUid: uid,
    createdAt: serverTimestamp(),
  });
};

export const pushNotification = async ({
  title,
  message,
  type = 'System',
  severity = 'info',
  relatedModule = '',
  relatedId = '',
}) => {
  const uid = await assertDbReady();
  const docRef = await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
    title,
    message,
    type,
    severity,
    relatedModule,
    relatedId,
    isRead: false,
    ownerUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

