import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { getTodayIsoDate } from '../utils/idGenerator';
import {
  compressImageDataUrl,
  estimateBase64Bytes,
} from '../components/OptionalAttachmentField';

const COLLECTION_NAME = 'iar_requests';
const LOCAL_STORAGE_KEY = 'iar_subsystem_requests_v1';
const SAFE_FIRESTORE_BYTES = 940 * 1024; // Stay safely under Firestore 1,048,576-byte limit

function readLocalRequests() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRequests(items) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('iar-local-update'));
}

function sortByUpdatedDesc(items) {
  return [...items].sort((a, b) => {
    const tA = new Date(a.updatedAtIso || a.createdAtIso || 0).getTime();
    const tB = new Date(b.updatedAtIso || b.createdAtIso || 0).getTime();
    return tB - tA;
  });
}

function getUtf8ByteSize(obj) {
  return new Blob([JSON.stringify(obj)]).size;
}

async function shrinkImageEntry(entry) {
  if (!entry?.dataUrl || !entry.dataUrl.startsWith('data:image/')) return entry;
  try {
    const shrunk = await compressImageDataUrl(entry.dataUrl, 760, 0.52);
    const bytes = estimateBase64Bytes(shrunk);
    if (bytes > 0 && bytes < estimateBase64Bytes(entry.dataUrl)) {
      return {
        ...entry,
        dataUrl: shrunk,
        fileSize: bytes,
        fileType: 'image/jpeg',
      };
    }
  } catch {
    // Keep original if browser cannot decode
  }
  return entry;
}

async function ensureFirestoreSafePayload(payload) {
  if (getUtf8ByteSize(payload) <= SAFE_FIRESTORE_BYTES) {
    return payload;
  }

  // Auto-compress any inline images across supportingDocuments, checklist, and findings
  const supportingDocuments = await Promise.all(
    (payload.auditRequest?.supportingDocuments || []).map(shrinkImageEntry)
  );
  const auditChecklist = await Promise.all(
    (payload.auditChecklist || []).map(async (item) => ({
      ...item,
      evidence: await shrinkImageEntry(item.evidence),
    }))
  );
  const auditFindings = await Promise.all(
    (payload.auditFindings || []).map(async (item) => ({
      ...item,
      evidence: await shrinkImageEntry(item.evidence),
    }))
  );

  const shrunkPayload = {
    ...payload,
    auditRequest: {
      ...payload.auditRequest,
      supportingDocuments,
    },
    auditChecklist,
    auditFindings,
  };

  const finalBytes = getUtf8ByteSize(shrunkPayload);
  if (finalBytes > SAFE_FIRESTORE_BYTES) {
    throw new Error(
      `Total attachments make this request ${(finalBytes / 1024).toFixed(0)} KB, exceeding Cloud Firestore's 1 MB free-plan document limit. Please remove 1-2 attached files or replace them with a Google Drive / OneDrive link in Step 7.`
    );
  }

  return shrunkPayload;
}

function sanitizeRecordForStorage(record) {
  const nowIso = new Date().toISOString();
  const reportDate = record.finalReport?.reportDate || getTodayIsoDate();

  return {
    ...record,
    finalReport: {
      ...record.finalReport,
      reportDate,
    },
    updatedAtIso: nowIso,
    createdAtIso: record.createdAtIso || nowIso,
  };
}

export function subscribeToIarRequests(onData, onError) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, COLLECTION_NAME), orderBy('updatedAtIso', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onData(list);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  const emitLocal = () => {
    onData(sortByUpdatedDesc(readLocalRequests()));
  };
  emitLocal();

  window.addEventListener('iar-local-update', emitLocal);
  window.addEventListener('storage', emitLocal);

  return () => {
    window.removeEventListener('iar-local-update', emitLocal);
    window.removeEventListener('storage', emitLocal);
  };
}

export async function fetchAllIarRequests() {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, COLLECTION_NAME), orderBy('updatedAtIso', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return sortByUpdatedDesc(readLocalRequests());
}

export async function saveIarRequest(record, isNew = true) {
  const prepared = sanitizeRecordForStorage(record);
  const docId = prepared.id || prepared.requestId;

  const basePayload = {
    ...prepared,
    id: docId,
    status: isNew ? 'Pending' : prepared.status || 'Pending',
  };

  const payload = await ensureFirestoreSafePayload(basePayload);

  if (isFirebaseConfigured && db) {
    const ref = doc(db, COLLECTION_NAME, docId);
    await setDoc(
      ref,
      {
        ...payload,
        updatedAt: serverTimestamp(),
        ...(isNew ? { createdAt: serverTimestamp() } : {}),
      },
      { merge: true }
    );
    return payload;
  }

  const list = readLocalRequests();
  const idx = list.findIndex((item) => item.id === docId || item.requestId === docId);
  if (idx >= 0) {
    list[idx] = payload;
  } else {
    list.unshift(payload);
  }
  writeLocalRequests(list);
  return payload;
}

export async function updateIarStatus(docId, status) {
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    const ref = doc(db, COLLECTION_NAME, docId);
    await updateDoc(ref, {
      status,
      updatedAtIso: nowIso,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  const list = readLocalRequests();
  const next = list.map((item) =>
    item.id === docId || item.requestId === docId
      ? { ...item, status, updatedAtIso: nowIso }
      : item
  );
  writeLocalRequests(next);
}

export async function deleteIarRequest(docId) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, COLLECTION_NAME, docId));
    return;
  }

  const list = readLocalRequests();
  writeLocalRequests(list.filter((item) => item.id !== docId && item.requestId !== docId));
}
