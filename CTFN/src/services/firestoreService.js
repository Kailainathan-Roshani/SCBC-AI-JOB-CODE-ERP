import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { formatFirebaseError, getFirebaseServices } from '../firebase/firebaseConfig';

const COLLECTION_NAME = 'ctfn_submissions';
const ACTIVE_SUBMISSION_ID_KEY = 'ctfn_active_submission_id';

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomFromAlphabet(length, alphabet) {
  const chars = [];
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      chars.push(alphabet[bytes[i] % alphabet.length]);
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      chars.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
    }
  }
  return chars.join('');
}

export function generateSubmissionId() {
  return `ctfn_${randomFromAlphabet(20, ID_ALPHABET)}`;
}

export function generateReferenceNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = randomFromAlphabet(6, REF_ALPHABET);
  return `CTFN-${y}${m}${d}-${suffix}`;
}

export function normalizeApplicationStatus(rawStatus) {
  const val = String(rawStatus || 'draft').toLowerCase();
  if (val === 'completed') return 'Completed';
  if (val === 'submitted') return 'Submitted';
  if (val === 'pending') return 'Pending';
  return 'Draft';
}

export function resolveTimestampIso(ts) {
  if (!ts) return '';
  if (typeof ts === 'string') return ts;
  if (typeof ts?.toDate === 'function') return ts.toDate().toISOString();
  if (ts instanceof Date) return ts.toISOString();
  return '';
}

function sanitizeDocumentsForStore(documents = [], applicationId = '') {
  return documents.map((item) => ({
    id: item.id,
    documentName: item.documentName || item.originalFileName || item.name || '',
    documentUrl: item.documentUrl || item.downloadUrl || '',
    fileType: item.fileType || item.type || '',
    fileSize: item.fileSize ?? item.size ?? 0,
    uploadDate: item.uploadDate || item.uploadTimestamp || item.uploadedAt || new Date().toISOString(),
    userId: item.userId || 'anonymous',
    applicationId: item.applicationId || applicationId || '',
    publicId: item.publicId || '',
    resourceType: item.resourceType || '',
    category: item.category || 'Supporting_Documents',
    submissionReferenceId: item.submissionReferenceId || '',
    storageProvider: item.storageProvider || (item.storagePath ? 'firebase' : 'cloudinary'),
    storagePath: item.storagePath || '',
  }));
}

function buildPayload(submissionId, referenceNumber, formData, status) {
  return {
    submissionId,
    referenceNumber,
    status,
    companyDetails: { ...formData.companyDetails },
    financialYearDetails: { ...formData.financialYearDetails },
    noOperationDetails: { ...formData.noOperationDetails },
    directors: (formData.directors || []).map((dir) => ({ ...dir })),
    secretaryDetails: { ...formData.secretaryDetails },
    documents: sanitizeDocumentsForStore(formData.documents || [], submissionId),
    declaration: { ...formData.declaration },
  };
}

function requireFirestore() {
  const { configured, db, missingKeys, initializationError } = getFirebaseServices();
  if (!configured || !db) {
    if (initializationError) {
      throw new Error(`Firebase initialization error: ${initializationError.message}`);
    }
    throw new Error(
      `Firebase is not configured. Missing environment variables: ${missingKeys.join(', ')}.`
    );
  }
  return db;
}

export function saveActiveSubmissionPointer(submissionId) {
  try {
    if (submissionId) {
      localStorage.setItem(ACTIVE_SUBMISSION_ID_KEY, submissionId);
    }
  } catch {
    // Ignore storage access restriction cleanly
  }
}

export function readActiveSubmissionPointer() {
  try {
    return localStorage.getItem(ACTIVE_SUBMISSION_ID_KEY) || null;
  } catch {
    return null;
  }
}

export function clearActiveSubmissionPointer() {
  try {
    localStorage.removeItem(ACTIVE_SUBMISSION_ID_KEY);
  } catch {
    // Ignore cleanly
  }
}

function normalizeRecordDoc(id, data = {}) {
  return {
    id,
    submissionId: data.submissionId || id,
    referenceNumber: data.referenceNumber || id,
    rawStatus: data.status || 'draft',
    statusLabel: normalizeApplicationStatus(data.status),
    companyDetails: data.companyDetails || {},
    financialYearDetails: data.financialYearDetails || {},
    noOperationDetails: data.noOperationDetails || {},
    directors: Array.isArray(data.directors) ? data.directors : [],
    secretaryDetails: data.secretaryDetails || {},
    documents: Array.isArray(data.documents) ? data.documents : [],
    declaration: data.declaration || {},
    createdAtIso: resolveTimestampIso(data.createdAt) || data.submittedAtClient || '',
    updatedAtIso: resolveTimestampIso(data.updatedAt) || data.submittedAtClient || '',
    submittedAtIso: resolveTimestampIso(data.submittedAt) || data.submittedAtClient || '',
  };
}

export function subscribeAllApplications(onData, onError) {
  let db;
  try {
    db = requireFirestore();
  } catch (err) {
    if (onError) onError(err);
    onData([]);
    return () => {};
  }

  const colRef = collection(db, COLLECTION_NAME);
  const q = query(colRef, orderBy('updatedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((snap) => normalizeRecordDoc(snap.id, snap.data()));
      onData(records);
    },
    (err) => {
      if (onError) onError(new Error(formatFirebaseError(err, 'Cloud Firestore list applications')));
    }
  );
}

export async function listAllApplications() {
  const db = requireFirestore();
  try {
    const colRef = collection(db, COLLECTION_NAME);
    const q = query(colRef, orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((snap) => normalizeRecordDoc(snap.id, snap.data()));
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore list applications'));
  }
}

export async function createFormRecord(submissionId, referenceNumber, formData) {
  const db = requireFirestore();
  const payload = buildPayload(submissionId, referenceNumber, formData, 'draft');

  try {
    const docRef = doc(db, COLLECTION_NAME, submissionId);
    await setDoc(docRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    saveActiveSubmissionPointer(submissionId);
    return { submissionId, referenceNumber, storageMode: 'firebase' };
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore create'));
  }
}

export async function updateFormRecord(submissionId, referenceNumber, formData) {
  const db = requireFirestore();
  const payload = buildPayload(submissionId, referenceNumber, formData, 'draft');

  try {
    const docRef = doc(db, COLLECTION_NAME, submissionId);
    await updateDoc(docRef, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    saveActiveSubmissionPointer(submissionId);
    return { submissionId, referenceNumber, storageMode: 'firebase' };
  } catch (err) {
    if (err?.code === 'not-found') {
      return createFormRecord(submissionId, referenceNumber, formData);
    }
    throw new Error(formatFirebaseError(err, 'Cloud Firestore update'));
  }
}

export async function retrieveFormRecord(submissionId) {
  if (!submissionId) return null;
  const db = requireFirestore();

  try {
    const docRef = doc(db, COLLECTION_NAME, submissionId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { ...snap.data(), ...normalizeRecordDoc(snap.id, snap.data()), storageMode: 'firebase' };
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore retrieve'));
  }
}

export async function saveDraft({ submissionId, referenceNumber, formData, existsInFirestore }) {
  if (existsInFirestore) {
    return updateFormRecord(submissionId, referenceNumber, formData);
  }
  return createFormRecord(submissionId, referenceNumber, formData);
}

export async function updateApplicationStatus(submissionId, nextStatus) {
  const db = requireFirestore();
  try {
    const docRef = doc(db, COLLECTION_NAME, submissionId);
    await updateDoc(docRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return { submissionId, status: nextStatus };
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore status update'));
  }
}

export async function submitFinalApplication({ submissionId, referenceNumber, formData }) {
  const db = requireFirestore();
  const submittedAtIso = new Date().toISOString();
  const payload = buildPayload(submissionId, referenceNumber, formData, 'Submitted');

  try {
    const docRef = doc(db, COLLECTION_NAME, submissionId);
    const existingSnap = await getDoc(docRef);

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        submittedAt: serverTimestamp(),
        submittedAtClient: submittedAtIso,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        submittedAt: serverTimestamp(),
        submittedAtClient: submittedAtIso,
      });
    }

    clearActiveSubmissionPointer();
    return {
      submissionId,
      referenceNumber,
      submittedAt: submittedAtIso,
      status: 'Submitted',
      storageMode: 'firebase',
    };
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore final submission'));
  }
}

const SETTINGS_COLLECTION = 'ctfn_settings';
const PORTAL_CONFIG_DOC_ID = 'portal_config';

export async function retrieveCtfnSettings() {
  const { configured } = getFirebaseServices();
  if (!configured) return null;
  const db = requireFirestore();
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, PORTAL_CONFIG_DOC_ID));
    if (!snap.exists()) return null;
    return snap.data();
  } catch {
    return null;
  }
}

export async function saveCtfnSettings(settingsPayload) {
  const db = requireFirestore();
  try {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, PORTAL_CONFIG_DOC_ID),
      {
        portalTitle: String(settingsPayload.portalTitle || '').trim(),
        defaultDeclarationStatement: String(settingsPayload.defaultDeclarationStatement || '').trim(),
        schemaNotice: String(settingsPayload.schemaNotice || '').trim(),
        autoSaveEnabled: Boolean(settingsPayload.autoSaveEnabled),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Cloud Firestore settings update'));
  }
}
