import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/firebase.js';
import { ITFP_DEFAULT_CONFIG } from '../config/itfpConfig.js';
import { COLLECTIONS } from '../constants/itfpConstants.js';
import { makeFilingKey, sanitizeText } from '../utils/validation.js';

export function ayDocId(assessmentYear) {
  return String(assessmentYear || '').trim().replace(/\//g, '_');
}

function actorMeta(actor) {
  return {
    uid: actor?.uid || '',
    name: actor?.name || 'Staff',
    role: actor?.role || 'staff',
  };
}

export async function addAuditLog(entry, actor) {
  try {
    await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
      ...entry,
      actor: actor ? actorMeta(actor) : entry.actor || null,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[ITFP] Audit log write skipped:', err?.message || err);
  }
}

export async function listAuditLogs(maxItems = 100) {
  const q = query(
    collection(db, COLLECTIONS.AUDIT_LOGS),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listCustomers() {
  const snap = await getDocs(collection(db, COLLECTIONS.CUSTOMERS));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getCustomer(id) {
  const snap = await getDoc(doc(db, COLLECTIONS.CUSTOMERS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listFilings(assessmentYear) {
  let q = collection(db, COLLECTIONS.FILINGS);
  if (assessmentYear) {
    q = query(q, where('assessmentYear', '==', assessmentYear));
  }
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  return rows;
}

export async function listFilingsByTin(tin) {
  const cleanTin = String(tin || '').trim();
  if (!cleanTin) return [];
  const q = query(collection(db, COLLECTIONS.FILINGS), where('tin', '==', cleanTin));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => String(b.assessmentYear || '').localeCompare(String(a.assessmentYear || '')));
  return rows;
}

export async function getFiling(id) {
  const snap = await getDoc(doc(db, COLLECTIONS.FILINGS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function findDuplicateFiling(tin, assessmentYear) {
  const cleanTin = String(tin || '').trim();
  const cleanAy = String(assessmentYear || '').trim();
  if (!cleanTin || !cleanAy) return null;

  const keyId = makeFilingKey(cleanTin, cleanAy);
  const keySnap = await getDoc(doc(db, COLLECTIONS.FILING_KEYS, keyId));
  if (keySnap.exists()) {
    const existingId = keySnap.data().filingId;
    if (existingId) {
      const existing = await getFiling(existingId);
      if (existing) return existing;
    }
  }

  const q = query(
    collection(db, COLLECTIONS.FILINGS),
    where('tin', '==', cleanTin),
    where('assessmentYear', '==', cleanAy)
  );
  const snap = await getDocs(q);
  return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
}

function buildCustomerSnapshot(payload, filingId, actor) {
  const firstEmployer = Array.isArray(payload.employers) && payload.employers[0]
    ? payload.employers[0].employerName
    : payload.employerName || '';

  return {
    fullName: sanitizeText(payload.fullName),
    nic: String(payload.nic || '').trim().toUpperCase(),
    tin: String(payload.tin || '').trim(),
    phone: sanitizeText(payload.phone),
    email: sanitizeText(payload.email),
    address: sanitizeText(payload.address),
    maritalStatus: payload.maritalStatus || 'Single',
    employerName: sanitizeText(firstEmployer),
    assessmentYear: payload.assessmentYear || '',
    status: payload.status || 'Draft',
    taxPayable: Number(payload.taxPayable || 0),
    refundAmount: Number(payload.refundAmount || 0),
    lastFilingId: filingId,
    updatedBy: actorMeta(actor),
    updatedAt: serverTimestamp(),
  };
}

export async function createFiling(payload, actor) {
  const cleanTin = String(payload.tin || '').trim();
  const cleanAy = String(payload.assessmentYear || '').trim();
  const keyId = makeFilingKey(cleanTin, cleanAy);

  const filingRef = doc(collection(db, COLLECTIONS.FILINGS));
  const keyRef = doc(db, COLLECTIONS.FILING_KEYS, keyId);
  const customerRef = doc(db, COLLECTIONS.CUSTOMERS, cleanTin);

  await runTransaction(db, async (tx) => {
    const keySnap = await tx.get(keyRef);
    if (keySnap.exists()) {
      const err = new Error('Duplicate Entry – An ITFP filing already exists for this TIN and Assessment Year.');
      err.code = 'DUPLICATE_FILING';
      err.existingFilingId = keySnap.data().filingId;
      throw err;
    }
    const custSnap = await tx.get(customerRef);

    tx.set(filingRef, {
      ...payload,
      customerId: cleanTin,
      tin: cleanTin,
      nic: String(payload.nic || '').trim().toUpperCase(),
      status: payload.status && !['Completed', 'Filed'].includes(payload.status) ? payload.status : 'Draft',
      createdBy: actorMeta(actor),
      updatedBy: actorMeta(actor),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.set(keyRef, {
      filingId: filingRef.id,
      tin: cleanTin,
      assessmentYear: cleanAy,
      createdBy: actorMeta(actor),
      createdAt: serverTimestamp(),
    });

    const custSnapData = buildCustomerSnapshot(payload, filingRef.id, actor);
    if (!custSnap.exists()) {
      custSnapData.createdAt = serverTimestamp();
      custSnapData.createdBy = actorMeta(actor);
    }
    tx.set(customerRef, custSnapData, { merge: true });
  });

  await addAuditLog(
    {
      action: 'CREATE_FILING',
      filingId: filingRef.id,
      tin: cleanTin,
      assessmentYear: cleanAy,
    },
    actor
  );

  return filingRef.id;
}

export async function updateFiling(filingId, payload, actor) {
  const cleanTin = String(payload.tin || '').trim();
  const filingRef = doc(db, COLLECTIONS.FILINGS, filingId);

  await updateDoc(filingRef, {
    ...payload,
    customerId: cleanTin || payload.customerId || '',
    tin: cleanTin,
    nic: String(payload.nic || '').trim().toUpperCase(),
    updatedBy: actorMeta(actor),
    updatedAt: serverTimestamp(),
  });

  if (cleanTin) {
    await setDoc(
      doc(db, COLLECTIONS.CUSTOMERS, cleanTin),
      buildCustomerSnapshot(payload, filingId, actor),
      { merge: true }
    );
  }
}

export async function completeFiling(filingId, payload, actor) {
  const cleanTin = String(payload.tin || '').trim();
  const finalPayload = {
    ...payload,
    status: 'Completed',
    completedAt: serverTimestamp(),
    completedBy: actorMeta(actor),
    updatedBy: actorMeta(actor),
    updatedAt: serverTimestamp(),
  };

  await updateDoc(doc(db, COLLECTIONS.FILINGS, filingId), finalPayload);

  if (cleanTin) {
    await setDoc(
      doc(db, COLLECTIONS.CUSTOMERS, cleanTin),
      buildCustomerSnapshot({ ...payload, status: 'Completed' }, filingId, actor),
      { merge: true }
    );
  }

  await addAuditLog(
    {
      action: 'COMPLETE_FILING',
      filingId,
      tin: cleanTin,
      assessmentYear: payload.assessmentYear || '',
    },
    actor
  );
}

export async function markFilingFiled(filingId, referenceNumber, payload, actor) {
  const cleanTin = String(payload.tin || '').trim();
  const refNum = sanitizeText(referenceNumber);

  await updateDoc(doc(db, COLLECTIONS.FILINGS, filingId), {
    status: 'Filed',
    filingReferenceNumber: refNum,
    filedAt: serverTimestamp(),
    filedBy: actorMeta(actor),
    updatedBy: actorMeta(actor),
    updatedAt: serverTimestamp(),
  });

  if (cleanTin) {
    await setDoc(
      doc(db, COLLECTIONS.CUSTOMERS, cleanTin),
      buildCustomerSnapshot({ ...payload, status: 'Filed' }, filingId, actor),
      { merge: true }
    );
  }

  await addAuditLog(
    {
      action: 'MARK_FILED',
      filingId,
      tin: cleanTin,
      assessmentYear: payload.assessmentYear || '',
      filingReferenceNumber: refNum,
    },
    actor
  );
}

export async function unlockFiling(filingId, reason, payload, actor) {
  const cleanReason = sanitizeText(reason) || 'Admin correction requested';
  await updateDoc(doc(db, COLLECTIONS.FILINGS, filingId), {
    status: 'In Progress',
    unlockedAt: serverTimestamp(),
    unlockedBy: actorMeta(actor),
    unlockReason: cleanReason,
    updatedBy: actorMeta(actor),
    updatedAt: serverTimestamp(),
  });

  if (payload?.tin) {
    await setDoc(
      doc(db, COLLECTIONS.CUSTOMERS, String(payload.tin).trim()),
      buildCustomerSnapshot({ ...payload, status: 'In Progress' }, filingId, actor),
      { merge: true }
    );
  }

  await addAuditLog(
    {
      action: 'ADMIN_UNLOCK',
      filingId,
      tin: payload?.tin || '',
      assessmentYear: payload?.assessmentYear || '',
      reason: cleanReason,
    },
    actor
  );
}

export async function addStaffNote(filingId, noteText, actor) {
  const text = sanitizeText(noteText);
  if (!text) return;
  await addDoc(collection(db, COLLECTIONS.STAFF_NOTES), {
    filingId,
    note: text,
    authorUid: actor?.uid || '',
    authorName: actor?.name || 'Staff',
    authorRole: actor?.role || 'staff',
    createdAt: serverTimestamp(),
  });
}

export async function listStaffNotes(filingId) {
  const q = query(collection(db, COLLECTIONS.STAFF_NOTES), where('filingId', '==', filingId));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  return rows;
}

export async function getTaxRules(assessmentYear) {
  if (!assessmentYear) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.TAX_RULES, ayDocId(assessmentYear)));
  return snap.exists() ? snap.data() : null;
}

export async function listTaxRules() {
  const snap = await getDocs(collection(db, COLLECTIONS.TAX_RULES));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function saveTaxRules(assessmentYear, data, actor) {
  const id = ayDocId(assessmentYear);
  await setDoc(
    doc(db, COLLECTIONS.TAX_RULES, id),
    {
      ...data,
      assessmentYear,
      updatedBy: actorMeta(actor),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await addAuditLog({ action: 'SAVE_TAX_RULES', assessmentYear, verified: Boolean(data.verified) }, actor);
}

export async function getSystemSettings() {
  const snap = await getDoc(doc(db, COLLECTIONS.SYSTEM_SETTINGS, 'main'));
  if (!snap.exists()) {
    return {
      maxFileSize: ITFP_DEFAULT_CONFIG.maxFileSizeBytes,
      t10Mandatory: ITFP_DEFAULT_CONFIG.t10Mandatory,
      tinPattern: ITFP_DEFAULT_CONFIG.tinPattern,
      filingDeadlineText: '',
    };
  }
  return {
    maxFileSize: ITFP_DEFAULT_CONFIG.maxFileSizeBytes,
    t10Mandatory: ITFP_DEFAULT_CONFIG.t10Mandatory,
    tinPattern: ITFP_DEFAULT_CONFIG.tinPattern,
    filingDeadlineText: '',
    ...snap.data(),
  };
}

export async function saveSystemSettings(data, actor) {
  await setDoc(
    doc(db, COLLECTIONS.SYSTEM_SETTINGS, 'main'),
    {
      ...data,
      updatedBy: actorMeta(actor),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await addAuditLog({ action: 'SAVE_SYSTEM_SETTINGS' }, actor);
}

export async function uploadDocument(filingId, file, category, actor, employerLabel = '') {
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `itfp/${filingId}/${category}/${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);

  const meta = {
    filingId,
    category,
    employerLabel: sanitizeText(employerLabel),
    name: file.name,
    size: file.size,
    type: file.type,
    url,
    path: storageRef.fullPath,
    uploadedBy: actorMeta(actor),
    uploadedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, COLLECTIONS.DOCUMENTS), meta);
  await addAuditLog(
    { action: 'UPLOAD_DOCUMENT', filingId, category, fileName: file.name },
    actor
  );
  return { id: docRef.id, ...meta };
}

export async function listDocuments(filingId) {
  const q = filingId
    ? query(collection(db, COLLECTIONS.DOCUMENTS), where('filingId', '==', filingId))
    : collection(db, COLLECTIONS.DOCUMENTS);
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
  return rows;
}

export async function deleteDocument(docId, path, actor, filingId = '') {
  if (path) {
    await deleteObject(ref(storage, path)).catch((err) => {
      if (err?.code !== 'storage/object-not-found') throw err;
    });
  }
  await deleteDoc(doc(db, COLLECTIONS.DOCUMENTS, docId));
  await addAuditLog({ action: 'DELETE_DOCUMENT', filingId, docId, path }, actor);
}
