import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit as firestoreLimit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const activeLocks = new Set();

export const COLLECTIONS = {
  COMPANIES: 'companies',
  APPOINTED_COMPANIES: 'appointedCompanies',
  RESOLUTIONS: 'resolutions',
  MEETINGS: 'meetings',
  MEETING_AGENDAS: 'meetingAgendas',
  MEETING_MINUTES: 'meetingMinutes',
  RESOLUTION_APPROVALS: 'resolutionApprovals',
  DIRECTORS: 'directors',
  PARTICIPANTS: 'participants',
  COORDINATION_TASKS: 'coordinationTasks',
  ACTION_ITEMS: 'actionItems',
  DOCUMENTS: 'documents',
  NOTIFICATIONS: 'notifications',
  SYSTEM_SETTINGS: 'systemSettings',
  ACTIVITY_LOGS: 'activityLogs',
};

export class FirebaseConfigurationError extends Error {
  constructor(
    message = 'Firebase is not configured. Add VITE_FIREBASE_* keys to .env to enable Cloud Firestore and Firebase Storage.'
  ) {
    super(message);
    this.name = 'FirebaseConfigurationError';
  }
}

export function assertFirestoreReady() {
  if (!isFirebaseConfigured || !db) {
    throw new FirebaseConfigurationError();
  }
}

export async function withSubmissionLock(lockKey, asyncFn) {
  if (activeLocks.has(lockKey)) {
    throw new Error('Submission is already in progress. Please wait.');
  }
  activeLocks.add(lockKey);
  try {
    return await asyncFn();
  } finally {
    activeLocks.delete(lockKey);
  }
}

export function subscribeToCollection(collectionName, onData, onError, options = {}) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const { orderField = 'createdAt', orderDirection = 'desc', maxResults } = options;
  const colRef = collection(db, collectionName);
  const constraints = [];
  if (orderField) {
    constraints.push(orderBy(orderField, orderDirection));
  }
  if (maxResults) {
    constraints.push(firestoreLimit(maxResults));
  }

  const q = constraints.length > 0 ? query(colRef, ...constraints) : colRef;

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));
      onData(rows);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function listCollection(collectionName, options = {}) {
  assertFirestoreReady();
  const { orderField = 'createdAt', orderDirection = 'desc', maxResults } = options;
  const colRef = collection(db, collectionName);
  const constraints = [];
  if (orderField) {
    constraints.push(orderBy(orderField, orderDirection));
  }
  if (maxResults) {
    constraints.push(firestoreLimit(maxResults));
  }
  const q = constraints.length > 0 ? query(colRef, ...constraints) : colRef;
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function getRecordById(collectionName, id) {
  assertFirestoreReady();
  const snap = await getDoc(doc(db, collectionName, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createRecord(collectionName, payload, lockKey) {
  assertFirestoreReady();
  const execute = async () => {
    const colRef = collection(db, collectionName);
    const data = {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(colRef, data);
    return { id: docRef.id, ...payload };
  };
  return lockKey ? withSubmissionLock(lockKey, execute) : execute();
}

export async function setRecord(collectionName, id, payload, lockKey) {
  assertFirestoreReady();
  const execute = async () => {
    const docRef = doc(db, collectionName, id);
    await setDoc(
      docRef,
      {
        ...payload,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { id, ...payload };
  };
  return lockKey ? withSubmissionLock(lockKey, execute) : execute();
}

export async function updateRecord(collectionName, id, payload, lockKey) {
  assertFirestoreReady();
  const execute = async () => {
    const docRef = doc(db, collectionName, id);
    await updateDoc(docRef, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { id, ...payload };
  };
  return lockKey ? withSubmissionLock(lockKey, execute) : execute();
}

export async function deleteRecord(collectionName, id) {
  assertFirestoreReady();
  await deleteDoc(doc(db, collectionName, id));
  return id;
}

export async function clearCollectionRecords(collectionName, ids) {
  assertFirestoreReady();
  if (!ids || ids.length === 0) return;
  const batch = writeBatch(db);
  for (const id of ids) {
    batch.delete(doc(db, collectionName, id));
  }
  await batch.commit();
}

export async function logActivity({
  eventType,
  entityType,
  entityId = '',
  entityLabel = '',
  companyId = '',
  companyName = '',
  details = '',
}) {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const colRef = collection(db, COLLECTIONS.ACTIVITY_LOGS);
    const ref = await addDoc(colRef, {
      eventType,
      entityType,
      entityId,
      entityLabel,
      companyId,
      companyName,
      details,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.warn('Activity log write skipped:', err?.message);
    return null;
  }
}

export async function emitNotification({
  category,
  title,
  message,
  relatedType = '',
  relatedId = '',
  companyId = '',
  severity = 'info',
}) {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const colRef = collection(db, COLLECTIONS.NOTIFICATIONS);
    const ref = await addDoc(colRef, {
      category,
      title,
      message,
      relatedType,
      relatedId,
      companyId,
      severity,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.warn('Notification write skipped:', err?.message);
    return null;
  }
}
