import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';

export const COLLECTIONS = {
  COMPANIES: 'companies',
  SHARE_CAPITAL: 'shareCapital',
  SHAREHOLDERS: 'shareholders',
  DIRECTORS: 'directors',
  SECRETARIES: 'secretaries',
  AUDITORS: 'auditors',
  ACCOUNTING_RECORDS: 'accountingRecords',
  AGM_DETAILS: 'agmDetails',
  BENEFICIAL_OWNERS: 'beneficialOwners',
  ATTACHMENTS: 'attachments',
  DECLARATIONS: 'declarations',
  APPLICATIONS: 'form15Applications',
  PAYMENTS: 'payments',
  SUBMISSION_RECORDS: 'submissionRecords',
};

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Please provide VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID in your .env file.'
    );
  }
  return db;
}

function normalizeDoc(snap) {
  return { id: snap.id, ...snap.data() };
}

export async function createRecord(collectionName, data) {
  const database = requireDb();
  const payload = {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const ref = await addDoc(collection(database, collectionName), payload);
  return { id: ref.id, ...data };
}

export async function upsertRecord(collectionName, docId, data) {
  const database = requireDb();
  const ref = doc(database, collectionName, docId);
  const existing = await getDoc(ref);
  const payload = {
    ...data,
    updatedAt: serverTimestamp(),
    ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
  };
  await setDoc(ref, payload, { merge: true });
  return { id: docId, ...data };
}

export async function getRecordById(collectionName, docId) {
  const database = requireDb();
  const ref = doc(database, collectionName, docId);
  const snap = await getDoc(ref);
  return snap.exists() ? normalizeDoc(snap) : null;
}

export async function updateRecord(collectionName, docId, data) {
  const database = requireDb();
  const ref = doc(database, collectionName, docId);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
  return { id: docId, ...data };
}

export async function deleteRecord(collectionName, docId) {
  const database = requireDb();
  const ref = doc(database, collectionName, docId);
  await deleteDoc(ref);
  return docId;
}

export async function listRecordsByApplication(collectionName, applicationId) {
  const database = requireDb();
  const q = query(
    collection(database, collectionName),
    where('applicationId', '==', applicationId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(normalizeDoc);
}

export async function listAllApplications() {
  const database = requireDb();
  const snap = await getDocs(collection(database, COLLECTIONS.APPLICATIONS));
  const items = snap.docs.map(normalizeDoc);
  return items.sort((a, b) => {
    const tA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
    const tB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
    return tB - tA;
  });
}

export async function listAllCompanies() {
  const database = requireDb();
  const snap = await getDocs(collection(database, COLLECTIONS.COMPANIES));
  return snap.docs.map(normalizeDoc);
}

export async function loadFullApplicationBundle(applicationId) {
  const appDoc = await getRecordById(COLLECTIONS.APPLICATIONS, applicationId);
  if (!appDoc) {
    throw new Error(`Form 15 application "${applicationId}" was not found.`);
  }

  const [
    companies,
    shareCapital,
    shareholders,
    directors,
    secretaries,
    auditors,
    accountingRecords,
    agmDetails,
    beneficialOwners,
    attachments,
    declarations,
    payments,
    submissionRecords,
  ] = await Promise.all([
    listRecordsByApplication(COLLECTIONS.COMPANIES, applicationId),
    listRecordsByApplication(COLLECTIONS.SHARE_CAPITAL, applicationId),
    listRecordsByApplication(COLLECTIONS.SHAREHOLDERS, applicationId),
    listRecordsByApplication(COLLECTIONS.DIRECTORS, applicationId),
    listRecordsByApplication(COLLECTIONS.SECRETARIES, applicationId),
    listRecordsByApplication(COLLECTIONS.AUDITORS, applicationId),
    listRecordsByApplication(COLLECTIONS.ACCOUNTING_RECORDS, applicationId),
    listRecordsByApplication(COLLECTIONS.AGM_DETAILS, applicationId),
    listRecordsByApplication(COLLECTIONS.BENEFICIAL_OWNERS, applicationId),
    listRecordsByApplication(COLLECTIONS.ATTACHMENTS, applicationId),
    listRecordsByApplication(COLLECTIONS.DECLARATIONS, applicationId),
    listRecordsByApplication(COLLECTIONS.PAYMENTS, applicationId),
    listRecordsByApplication(COLLECTIONS.SUBMISSION_RECORDS, applicationId),
  ]);

  return {
    application: appDoc,
    company: companies[0] || null,
    shareCapital,
    shareholders,
    directors,
    secretary: secretaries[0] || null,
    auditor: auditors[0] || null,
    accountingRecord: accountingRecords[0] || null,
    agmDetail: agmDetails[0] || null,
    beneficialOwners,
    attachments,
    declaration: declarations[0] || null,
    payments,
    submissionRecord: submissionRecords[0] || null,
  };
}

export async function deleteApplicationCascade(applicationId) {
  const collectionsToClear = [
    COLLECTIONS.COMPANIES,
    COLLECTIONS.SHARE_CAPITAL,
    COLLECTIONS.SHAREHOLDERS,
    COLLECTIONS.DIRECTORS,
    COLLECTIONS.SECRETARIES,
    COLLECTIONS.AUDITORS,
    COLLECTIONS.ACCOUNTING_RECORDS,
    COLLECTIONS.AGM_DETAILS,
    COLLECTIONS.BENEFICIAL_OWNERS,
    COLLECTIONS.ATTACHMENTS,
    COLLECTIONS.DECLARATIONS,
    COLLECTIONS.PAYMENTS,
    COLLECTIONS.SUBMISSION_RECORDS,
  ];

  for (const col of collectionsToClear) {
    const items = await listRecordsByApplication(col, applicationId);
    await Promise.all(items.map((item) => deleteRecord(col, item.id)));
  }
  await deleteRecord(COLLECTIONS.APPLICATIONS, applicationId);
}
