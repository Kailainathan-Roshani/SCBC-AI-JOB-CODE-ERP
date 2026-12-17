import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';
import { timeValue } from '../utils/display';

export const COLLECTIONS = {
  APPLICATIONS: 'form06Applications',
  COMPANIES: 'form06Companies',
  SHARE_ISSUES: 'form06ShareIssues',
  SHAREHOLDERS: 'form06Shareholders',
  ALLOCATIONS: 'form06Allocations',
  CAPITAL: 'form06Capital',
  DOCUMENTS: 'form06Documents',
  SUBMISSIONS: 'form06Submissions',
};

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add the VITE_FIREBASE_* keys in .env.');
  }
  return db;
}

function stripValue(value) {
  if (Array.isArray(value)) return value.map(stripValue);
  if (value && typeof value === 'object' && typeof value.toMillis !== 'function' && !(value instanceof Date)) {
    const next = {};
    Object.entries(value).forEach(([key, item]) => {
      if (item !== undefined) next[key] = stripValue(item);
    });
    return next;
  }
  return value;
}

export function normalizeDoc(snap) {
  return { id: snap.id, ...snap.data() };
}

export async function upsertRecord(collectionName, docId, data) {
  const database = requireDb();
  const ref = doc(database, collectionName, docId);
  const existing = await getDoc(ref);
  const { id, createdAt, updatedAt, updatedAtIso, ...rest } = data || {};
  const payload = stripValue(rest);
  payload.updatedAt = serverTimestamp();
  payload.updatedAtIso = new Date().toISOString();
  if (!existing.exists()) payload.createdAt = serverTimestamp();
  await setDoc(ref, payload, { merge: true });
  return { id: docId, ...rest, updatedAtIso: payload.updatedAtIso };
}

export async function getRecord(collectionName, docId) {
  const database = requireDb();
  const snap = await getDoc(doc(database, collectionName, docId));
  return snap.exists() ? normalizeDoc(snap) : null;
}

export async function deleteRecord(collectionName, docId) {
  const database = requireDb();
  await deleteDoc(doc(database, collectionName, docId));
}

export async function listCollection(collectionName) {
  const database = requireDb();
  const snap = await getDocs(collection(database, collectionName));
  return snap.docs
    .map(normalizeDoc)
    .sort((a, b) => timeValue(b.updatedAtIso || b.updatedAt || b.submittedAt) - timeValue(a.updatedAtIso || a.updatedAt || a.submittedAt));
}

export async function listByApplication(collectionName, applicationId) {
  const database = requireDb();
  const rows = query(collection(database, collectionName), where('applicationId', '==', applicationId));
  const snap = await getDocs(rows);
  return snap.docs.map(normalizeDoc);
}

async function deleteQueryBatch(collectionName, applicationId) {
  const items = await listByApplication(collectionName, applicationId);
  const database = requireDb();
  const chunkSize = 400;
  for (let i = 0; i < items.length; i += chunkSize) {
    const batch = writeBatch(database);
    items.slice(i, i + chunkSize).forEach((item) => {
      batch.delete(doc(database, collectionName, item.id));
    });
    if (items.slice(i, i + chunkSize).length) await batch.commit();
  }
  return items;
}

export async function loadFullNotice(applicationId) {
  const application = await getRecord(COLLECTIONS.APPLICATIONS, applicationId);
  if (!application) throw new Error('This Form 06 notice was not found in Firestore.');
  const [company, shareIssue, capital, shareholders, allocations, documents] = await Promise.all([
    getRecord(COLLECTIONS.COMPANIES, applicationId),
    getRecord(COLLECTIONS.SHARE_ISSUES, applicationId),
    getRecord(COLLECTIONS.CAPITAL, applicationId),
    listByApplication(COLLECTIONS.SHAREHOLDERS, applicationId),
    listByApplication(COLLECTIONS.ALLOCATIONS, applicationId),
    listByApplication(COLLECTIONS.DOCUMENTS, applicationId),
  ]);
  return {
    application,
    company,
    shareIssue,
    capital,
    shareholders,
    allocations,
    documents,
  };
}

export async function deleteNoticeCascade(applicationId) {
  const documents = await deleteQueryBatch(COLLECTIONS.DOCUMENTS, applicationId);
  await Promise.all([
    deleteQueryBatch(COLLECTIONS.SHAREHOLDERS, applicationId),
    deleteQueryBatch(COLLECTIONS.ALLOCATIONS, applicationId),
    deleteQueryBatch(COLLECTIONS.SUBMISSIONS, applicationId),
  ]);
  await Promise.all([
    deleteRecord(COLLECTIONS.COMPANIES, applicationId).catch(() => null),
    deleteRecord(COLLECTIONS.SHARE_ISSUES, applicationId).catch(() => null),
    deleteRecord(COLLECTIONS.CAPITAL, applicationId).catch(() => null),
    deleteRecord(COLLECTIONS.APPLICATIONS, applicationId).catch(() => null),
  ]);
  return documents;
}
