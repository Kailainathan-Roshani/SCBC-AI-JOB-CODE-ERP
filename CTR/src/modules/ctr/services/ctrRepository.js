import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  getFirebaseConfigDiagnostics,
  getFirebaseInstances,
  isLocalTestSessionAllowed,
} from '../../../firebase';
import { formatCtrReference } from '../utils/reference';

const DEMO_MODE = import.meta.env.VITE_CTR_FIREBASE_DEMO === 'true';
const APPS_COLLECTION = DEMO_MODE ? 'ctr_demo_applications' : 'ctr_applications';
const ACTIVITY_COLLECTION = DEMO_MODE ? 'ctr_demo_activity' : 'ctr_activity';
const COUNTERS_COLLECTION = DEMO_MODE ? 'ctr_demo_counters' : 'ctr_counters';

const LOCAL_APPS_KEY = 'scbc_ctr_local_applications_v1';
const LOCAL_ACTIVITY_KEY = 'scbc_ctr_local_activity_v1';
const LOCAL_COUNTERS_KEY = 'scbc_ctr_local_counters_v1';

const localListeners = new Set();

export class CtrServiceError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'CtrServiceError';
    this.code = code;
    this.details = details;
  }
}

export class StorageUnavailableError extends CtrServiceError {
  constructor(
    message = 'Document upload is unavailable because Cloud Storage is not enabled on the current plan. Your draft and application data are preserved, and missing documents remain marked Document Pending.'
  ) {
    super('storage-unavailable', message);
    this.name = 'StorageUnavailableError';
  }
}

export function mapFirebaseError(error, fallbackMessage = 'Operation failed.') {
  if (error instanceof CtrServiceError) return error;
  const code = error?.code || 'unknown';

  if (code === 'permission-denied') {
    return new CtrServiceError(
      code,
      'You do not have permission to perform this action. Check your role authorization and security rules.',
      error
    );
  }
  if (code === 'unauthenticated') {
    return new CtrServiceError(
      code,
      'Your session is not authenticated for backend access.',
      error
    );
  }
  if (code === 'failed-precondition') {
    return new CtrServiceError(
      code,
      'A required database index or precondition is missing. Deploy firestore.indexes.json and try again.',
      error
    );
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return new CtrServiceError(
      code,
      'Unable to reach backend database services. Check your network connection and backend configuration.',
      error
    );
  }
  if (String(code).startsWith('storage/')) {
    return new CtrServiceError(
      code,
      'Cloud Storage could not complete the file transfer. Verify Storage is provisioned and rules allow access.',
      error
    );
  }

  return new CtrServiceError(code, error?.message || fallbackMessage, error);
}

export function getPersistenceMode() {
  const diagnostics = getFirebaseConfigDiagnostics();
  const { db, storage, initError } = getFirebaseInstances();

  if (diagnostics.isConfigured && db) {
    return {
      mode: 'firebase', demoMode: DEMO_MODE,
      storageAvailable: !DEMO_MODE && Boolean(storage && diagnostics.storageAvailable),
      diagnostics,
      initError,
    };
  }

  if (diagnostics.isPartial && !isLocalTestSessionAllowed()) {
    return {
      mode: 'error',
      storageAvailable: false,
      diagnostics,
      initError: diagnostics.connectionMessage,
    };
  }

  if (isLocalTestSessionAllowed()) {
    return {
      mode: 'local_test',
      storageAvailable: false,
      diagnostics,
      initError,
    };
  }

  return {
    mode: 'error',
    storageAvailable: false,
    diagnostics,
    initError: initError || 'Backend database is not configured.',
  };
}

function readLocalJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
  notifyLocalSubscribers();
}

function notifyLocalSubscribers() {
  localListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore subscriber errors during teardown
    }
  });
}

function sortByDateDesc(items, field = 'updatedAt') {
  return [...items].sort((a, b) => {
    const tA = new Date(a?.[field] || a?.createdAt || 0).getTime();
    const tB = new Date(b?.[field] || b?.createdAt || 0).getTime();
    return tB - tA;
  });
}

function makeLocalId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const ctrRepository = {
  async generateUniqueReference() {
    const year = new Date().getFullYear();
    const persistence = getPersistenceMode();

    if (persistence.mode === 'error') {
      throw new CtrServiceError('backend-unconfigured', persistence.initError);
    }

    if (persistence.mode === 'local_test') {
      const counters = readLocalJson(LOCAL_COUNTERS_KEY, {});
      const counterKey = `ctr_${year}`;
      const nextSeq = Number(counters[counterKey]?.lastSeq || 0) + 1;
      counters[counterKey] = { year, lastSeq: nextSeq, updatedAt: new Date().toISOString() };
      writeLocalJson(LOCAL_COUNTERS_KEY, counters);
      return formatCtrReference(year, nextSeq);
    }

    const { db } = getFirebaseInstances();
    const counterRef = doc(db, COUNTERS_COLLECTION, `ctr_${year}`);

    try {
      const seq = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(counterRef);
        const currentSeq = snap.exists() ? Number(snap.data().lastSeq || 0) : 0;
        const nextSeq = currentSeq + 1;
        transaction.set(
          counterRef,
          {
            year,
            lastSeq: nextSeq,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        return nextSeq;
      });
      return formatCtrReference(year, seq);
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to allocate unique CTR reference number.');
    }
  },

  async createApplication(payload) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      throw new CtrServiceError('backend-unconfigured', persistence.initError);
    }

    if (persistence.mode === 'local_test') {
      const apps = readLocalJson(LOCAL_APPS_KEY, []);
      const nowIso = new Date().toISOString();
      const created = {
        ...payload,
        id: makeLocalId('ctr_app'),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      apps.unshift(created);
      writeLocalJson(LOCAL_APPS_KEY, apps);
      return created;
    }

    const { db } = getFirebaseInstances();
    try {
      const docRef = await addDoc(collection(db, APPS_COLLECTION), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const createdSnap = await getDoc(docRef);
      return { id: docRef.id, ...createdSnap.data() };
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to create CTR application.');
    }
  },

  async getApplicationById(applicationId) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      throw new CtrServiceError('backend-unconfigured', persistence.initError);
    }

    if (persistence.mode === 'local_test') {
      const apps = readLocalJson(LOCAL_APPS_KEY, []);
      return apps.find((item) => item.id === applicationId) || null;
    }

    const { db } = getFirebaseInstances();
    try {
      const snap = await getDoc(doc(db, APPS_COLLECTION, applicationId));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to load CTR application.');
    }
  },

  async updateApplication(applicationId, updates) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      throw new CtrServiceError('backend-unconfigured', persistence.initError);
    }

    if (persistence.mode === 'local_test') {
      const apps = readLocalJson(LOCAL_APPS_KEY, []);
      const idx = apps.findIndex((item) => item.id === applicationId);
      if (idx === -1) {
        throw new CtrServiceError('not-found', 'CTR application record was not found.');
      }
      const updated = {
        ...apps[idx],
        ...updates,
        id: applicationId,
        updatedAt: new Date().toISOString(),
      };
      apps[idx] = updated;
      writeLocalJson(LOCAL_APPS_KEY, apps);
      return updated;
    }

    const { db } = getFirebaseInstances();
    try {
      const appRef = doc(db, APPS_COLLECTION, applicationId);
      await updateDoc(appRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      const snap = await getDoc(appRef);
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to update CTR application.');
    }
  },

  async appendActivity(entry) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      throw new CtrServiceError('backend-unconfigured', persistence.initError);
    }

    if (persistence.mode === 'local_test') {
      const items = readLocalJson(LOCAL_ACTIVITY_KEY, []);
      const created = {
        ...entry,
        id: makeLocalId('ctr_act'),
        createdAt: new Date().toISOString(),
      };
      items.unshift(created);
      writeLocalJson(LOCAL_ACTIVITY_KEY, items);
      return created;
    }

    const { db } = getFirebaseInstances();
    try {
      const docRef = await addDoc(collection(db, ACTIVITY_COLLECTION), {
        ...entry,
        createdAt: serverTimestamp(),
      });
      return { id: docRef.id, ...entry };
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to record CTR activity log entry.');
    }
  },

  subscribeApplications(onData, onError) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      onError?.(new CtrServiceError('backend-unconfigured', persistence.initError));
      return () => {};
    }

    if (persistence.mode === 'local_test') {
      const emit = () => {
        const apps = readLocalJson(LOCAL_APPS_KEY, []);
        onData(sortByDateDesc(apps, 'updatedAt'));
      };
      emit();
      localListeners.add(emit);
      const onStorage = (event) => {
        if (event.key === LOCAL_APPS_KEY) emit();
      };
      window.addEventListener('storage', onStorage);
      return () => {
        localListeners.delete(emit);
        window.removeEventListener('storage', onStorage);
      };
    }

    const { db } = getFirebaseInstances();
    const q = query(collection(db, APPS_COLLECTION), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onData(rows);
      },
      (error) => {
        onError?.(mapFirebaseError(error, 'Unable to load CTR applications.'));
      }
    );
  },

  subscribeApplicationById(applicationId, onData, onError) {
    if (!applicationId) {
      onData(null);
      return () => {};
    }

    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      onError?.(new CtrServiceError('backend-unconfigured', persistence.initError));
      return () => {};
    }

    if (persistence.mode === 'local_test') {
      const emit = () => {
        const apps = readLocalJson(LOCAL_APPS_KEY, []);
        onData(apps.find((item) => item.id === applicationId) || null);
      };
      emit();
      localListeners.add(emit);
      return () => localListeners.delete(emit);
    }

    const { db } = getFirebaseInstances();
    return onSnapshot(
      doc(db, APPS_COLLECTION, applicationId),
      (snap) => {
        onData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      },
      (error) => {
        onError?.(mapFirebaseError(error, 'Unable to subscribe to application details.'));
      }
    );
  },

  subscribeActivity({ applicationId = null } = {}, onData, onError) {
    const persistence = getPersistenceMode();
    if (persistence.mode === 'error') {
      onError?.(new CtrServiceError('backend-unconfigured', persistence.initError));
      return () => {};
    }

    if (persistence.mode === 'local_test') {
      const emit = () => {
        const all = readLocalJson(LOCAL_ACTIVITY_KEY, []);
        const filtered = applicationId
          ? all.filter((item) => item.applicationId === applicationId)
          : all;
        onData(sortByDateDesc(filtered, 'createdAt'));
      };
      emit();
      localListeners.add(emit);
      return () => localListeners.delete(emit);
    }

    const { db } = getFirebaseInstances();
    const q = applicationId
      ? query(
          collection(db, ACTIVITY_COLLECTION),
          where('applicationId', '==', applicationId),
          orderBy('createdAt', 'desc')
        )
      : query(collection(db, ACTIVITY_COLLECTION), orderBy('createdAt', 'desc'));

    return onSnapshot(
      q,
      (snapshot) => {
        onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (error) => {
        onError?.(mapFirebaseError(error, 'Unable to load activity history.'));
      }
    );
  },

  async uploadDocumentFile(applicationId, docKey, file, actor) {
    const persistence = getPersistenceMode();
    if (!persistence.storageAvailable) {
      throw new StorageUnavailableError();
    }

    const { storage } = getFirebaseInstances();
    if (!storage) {
      throw new StorageUnavailableError();
    }

    const safeFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storagePath = `ctr/${applicationId}/documents/${docKey}/${safeFileName}`;
    const storageRef = ref(storage, storagePath);

    try {
      const uploadResult = await uploadBytes(storageRef, file, {
        contentType: file.type,
        customMetadata: {
          docKey,
          uploadedByRole: actor?.role || 'staff',
        },
      });
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      return {
        docKey,
        fileName: file.name,
        storagePath,
        downloadUrl,
        size: file.size,
        contentType: file.type,
        uploadedAt: new Date().toISOString(),
        uploadedByRole: actor?.role || 'staff',
      };
    } catch (error) {
      throw mapFirebaseError(error, 'Failed to upload document file.');
    }
  },

  async deleteDocumentFile(storagePath) {
    if (!storagePath) return;
    const persistence = getPersistenceMode();
    if (!persistence.storageAvailable) {
      throw new StorageUnavailableError();
    }
    const { storage } = getFirebaseInstances();
    if (!storage) {
      throw new StorageUnavailableError();
    }

    try {
      await deleteObject(ref(storage, storagePath));
    } catch (error) {
      if (error?.code === 'storage/object-not-found') return;
      throw mapFirebaseError(error, 'Failed to remove file from storage.');
    }
  },

  clearLocalTestStore() {
    window.localStorage.removeItem(LOCAL_APPS_KEY);
    window.localStorage.removeItem(LOCAL_ACTIVITY_KEY);
    window.localStorage.removeItem(LOCAL_COUNTERS_KEY);
    notifyLocalSubscribers();
  },
};
