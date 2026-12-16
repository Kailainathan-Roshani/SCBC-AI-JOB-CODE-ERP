import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, ensureSessionAuth } from './config';

export const COLLECTIONS = {
  COMPANIES: 'companies',
  CLIENTS: 'clients',
  VAT_REGISTRATIONS: 'vatRegistrations',
  SALES: 'sales',
  PURCHASES: 'purchases',
  VAT_CALCULATIONS: 'vatCalculations',
  VAT_RETURNS: 'vatReturns',
  VAT_PAYMENTS: 'vatPayments',
  DOCUMENTS: 'documents',
  VAT_SETTINGS: 'vatSettings',
};

export function normalizeFirebaseError(err) {
  if (!err) return 'Unknown Firebase error occurred.';
  const code = err.code || '';
  if (code === 'permission-denied') {
    return 'Firestore permission denied. Ensure your Firebase session is authorized and Firestore Security Rules allow access.';
  }
  if (code === 'unavailable') {
    return 'Unable to reach Firebase Firestore. Please check your internet connection.';
  }
  if (code === 'unauthenticated') {
    return 'Firebase session is unauthenticated. Enable authorized session access.';
  }
  if (code === 'not-found') {
    return 'The requested record could not be found in Firestore.';
  }
  return err.message || 'Firebase operation failed.';
}

function toTimestampMillis(value) {
  if (!value) return 0;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? 0 : t;
  }
  if (value?.seconds) return value.seconds * 1000;
  return 0;
}

export function subscribeCollection(collectionName, onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  (async () => {
    try {
      await ensureSessionAuth();
      if (!active) return;
      const colRef = collection(db, collectionName);
      unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
          items.sort((a, b) => {
            const ta = toTimestampMillis(a.updatedAt || a.createdAt);
            const tb = toTimestampMillis(b.updatedAt || b.createdAt);
            return tb - ta;
          });
          onData(items);
        },
        (err) => {
          onError?.(normalizeFirebaseError(err));
        }
      );
    } catch (err) {
      if (active) onError?.(normalizeFirebaseError(err));
    }
  })();

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function createRecord(collectionName, payload) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* keys in .env to save records.');
  }
  await ensureSessionAuth();
  try {
    const colRef = collection(db, collectionName);
    const ref = await addDoc(colRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    throw new Error(normalizeFirebaseError(err));
  }
}

export async function updateRecord(collectionName, id, payload) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* keys in .env to update records.');
  }
  if (!id) throw new Error('Record ID is required for update.');
  await ensureSessionAuth();
  try {
    const docRef = doc(db, collectionName, id);
    await updateDoc(docRef, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    throw new Error(normalizeFirebaseError(err));
  }
}

export async function deleteRecord(collectionName, id) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  if (!id) throw new Error('Record ID is required for deletion.');
  await ensureSessionAuth();
  try {
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
    return true;
  } catch (err) {
    throw new Error(normalizeFirebaseError(err));
  }
}

export async function upsertSetting(settingId, payload) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* keys in .env to save settings.');
  }
  await ensureSessionAuth();
  try {
    const docRef = doc(db, COLLECTIONS.VAT_SETTINGS, settingId);
    await setDoc(
      docRef,
      {
        ...payload,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return settingId;
  } catch (err) {
    throw new Error(normalizeFirebaseError(err));
  }
}
