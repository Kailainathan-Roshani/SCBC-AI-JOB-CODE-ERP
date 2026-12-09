import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/firebase.js';
import { F03_COLLECTIONS, HISTORY_ACTIONS } from '../utils/f03Constants.js';
import { normalizeRegNumber, regNumberKey, sanitizeText } from '../utils/f03Validation.js';
import { recordHistory } from './f03HistoryService.js';

function actorMeta(actor) {
  return {
    uid: actor?.uid || '',
    name: actor?.name || 'Staff',
    role: actor?.role || 'staff',
  };
}

function buildApplicationCode(docId) {
  const yr = new Date().getFullYear();
  return `F03-${yr}-${docId.slice(0, 6).toUpperCase()}`;
}

export async function listActiveStaffUsers() {
  try {
    const snap = await getDocs(query(collection(db, 'users'), where('active', '==', true)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export async function listApplications({ includeDeleted = false, maxResults = 250 } = {}) {
  const q = query(
    collection(db, F03_COLLECTIONS.APPLICATIONS),
    orderBy('updatedAt', 'desc'),
    limit(maxResults)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return includeDeleted ? rows : rows.filter((r) => r.isDeleted !== true);
}

export async function getApplication(id) {
  if (!id) return null;
  const snap = await getDoc(doc(db, F03_COLLECTIONS.APPLICATIONS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function findDuplicateByRegNumber(registrationNumber, excludeId = null) {
  const norm = normalizeRegNumber(registrationNumber);
  if (!norm) return null;

  const keyId = regNumberKey(norm);
  const keySnap = await getDoc(doc(db, F03_COLLECTIONS.KEYS, keyId));
  if (keySnap.exists()) {
    const existingDocId = keySnap.data().docId;
    if (existingDocId && existingDocId !== excludeId) {
      const app = await getApplication(existingDocId);
      if (app && app.isDeleted !== true) return app;
    }
  }

  const q = query(
    collection(db, F03_COLLECTIONS.APPLICATIONS),
    where('registrationNumberNorm', '==', norm)
  );
  const snap = await getDocs(q);
  const match = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .find((a) => a.id !== excludeId && a.isDeleted !== true);
  return match || null;
}

export async function createApplication(payload, actor) {
  const normReg = normalizeRegNumber(payload.companyDetails?.registrationNumber);
  if (!normReg) {
    throw new Error('Company Registration Number is required.');
  }
  const keyId = regNumberKey(normReg);
  const appRef = doc(collection(db, F03_COLLECTIONS.APPLICATIONS));
  const keyRef = doc(db, F03_COLLECTIONS.KEYS, keyId);
  const applicationId = buildApplicationCode(appRef.id);

  const docData = {
    ...payload,
    applicationId,
    registrationNumberNorm: normReg,
    currentStatus: 'Draft',
    previousStatus: '',
    isDeleted: false,
    createdBy: actor?.uid || '',
    createdByName: actor?.name || 'Staff',
    createdByMeta: actorMeta(actor),
    updatedBy: actor?.uid || '',
    updatedByName: actor?.name || 'Staff',
    updatedByMeta: actorMeta(actor),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await runTransaction(db, async (tx) => {
    const keySnap = await tx.get(keyRef);
    if (keySnap.exists()) {
      const err = new Error(`Duplicate Registration Number – An active F03 application already exists for "${normReg}".`);
      err.code = 'DUPLICATE_REG';
      err.existingDocId = keySnap.data().docId;
      throw err;
    }
    tx.set(appRef, docData);
    tx.set(keyRef, {
      docId: appRef.id,
      applicationId,
      registrationNumberNorm: normReg,
      createdBy: actor?.uid || '',
      createdAt: serverTimestamp(),
    });
  });

  await recordHistory({
    applicationId: appRef.id,
    actionType: HISTORY_ACTIONS.CREATED,
    newValue: `${applicationId} (${normReg})`,
    description: `Created Form 03 draft for ${payload.companyDetails?.companyName || normReg}.`,
    actor,
  });

  return { id: appRef.id, applicationId };
}

export async function updateApplication(
  docId,
  payload,
  actor,
  { actionType = HISTORY_ACTIONS.UPDATED, description = 'Updated application details.' } = {}
) {
  const appRef = doc(db, F03_COLLECTIONS.APPLICATIONS, docId);
  const newNorm = normalizeRegNumber(payload.companyDetails?.registrationNumber);
  const newKeyId = regNumberKey(newNorm);

  await runTransaction(db, async (tx) => {
    const curSnap = await tx.get(appRef);
    if (!curSnap.exists()) throw new Error('Application not found.');
    const cur = curSnap.data();
    const oldNorm = cur.registrationNumberNorm || '';
    const oldKeyId = oldNorm ? regNumberKey(oldNorm) : '';

    if (newNorm && newKeyId !== oldKeyId) {
      const newKeyRef = doc(db, F03_COLLECTIONS.KEYS, newKeyId);
      const newKeySnap = await tx.get(newKeyRef);
      if (newKeySnap.exists() && newKeySnap.data().docId !== docId) {
        const err = new Error(`Duplicate Registration Number – "${newNorm}" is already used by another application.`);
        err.code = 'DUPLICATE_REG';
        err.existingDocId = newKeySnap.data().docId;
        throw err;
      }
      if (oldKeyId) {
        tx.delete(doc(db, F03_COLLECTIONS.KEYS, oldKeyId));
      }
      tx.set(newKeyRef, {
        docId,
        applicationId: cur.applicationId || docId,
        registrationNumberNorm: newNorm,
        updatedAt: serverTimestamp(),
      });
    }

    tx.update(appRef, {
      ...payload,
      registrationNumberNorm: newNorm || oldNorm,
      updatedBy: actor?.uid || '',
      updatedByName: actor?.name || 'Staff',
      updatedByMeta: actorMeta(actor),
      updatedAt: serverTimestamp(),
    });
  });

  await recordHistory({
    applicationId: docId,
    actionType,
    description,
    actor,
  });
}

export async function changeApplicationStatus({
  docId,
  payload,
  fromStatus,
  toStatus,
  remark = '',
  remarkType = 'General Remark',
  actor,
}) {
  const appRef = doc(db, F03_COLLECTIONS.APPLICATIONS, docId);
  const extra = {};
  if (toStatus === 'Completed') {
    extra.completedAt = serverTimestamp();
    extra.completedBy = actorMeta(actor);
  }
  if (toStatus === 'Approved') {
    extra.approvedAt = serverTimestamp();
    extra.approvedBy = actorMeta(actor);
  }

  await updateDoc(appRef, {
    ...payload,
    previousStatus: fromStatus,
    currentStatus: toStatus,
    statusChangedBy: actor?.uid || '',
    statusChangedByName: actor?.name || 'Staff',
    statusChangedAt: serverTimestamp(),
    updatedBy: actor?.uid || '',
    updatedByName: actor?.name || 'Staff',
    updatedByMeta: actorMeta(actor),
    updatedAt: serverTimestamp(),
    ...extra,
  });

  if (sanitizeText(remark)) {
    await addDoc(collection(db, F03_COLLECTIONS.REMARKS), {
      applicationId: docId,
      remark: sanitizeText(remark),
      remarkType: remarkType || 'General Remark',
      createdBy: actor?.uid || '',
      createdByName: actor?.name || 'Staff',
      createdByRole: actor?.role || 'staff',
      createdAt: serverTimestamp(),
    });
  }

  await recordHistory({
    applicationId: docId,
    actionType: toStatus === 'Completed' ? HISTORY_ACTIONS.COMPLETED : HISTORY_ACTIONS.STATUS_CHANGED,
    previousValue: fromStatus,
    newValue: toStatus,
    description: sanitizeText(remark)
      ? `Status changed from "${fromStatus}" to "${toStatus}". Note: ${sanitizeText(remark)}`
      : `Status changed from "${fromStatus}" to "${toStatus}".`,
    actor,
  });
}

export async function addRemark({ applicationId, remark, remarkType = 'General Remark', actor }) {
  const text = sanitizeText(remark);
  if (!text) return;

  await addDoc(collection(db, F03_COLLECTIONS.REMARKS), {
    applicationId,
    remark: text,
    remarkType,
    createdBy: actor?.uid || '',
    createdByName: actor?.name || 'Staff',
    createdByRole: actor?.role || 'staff',
    createdAt: serverTimestamp(),
  });

  await recordHistory({
    applicationId,
    actionType: HISTORY_ACTIONS.REMARK_ADDED,
    newValue: `[${remarkType}] ${text}`,
    description: `Added ${remarkType} remark.`,
    actor,
  });
}

export async function listRemarks(applicationId) {
  if (!applicationId) return [];
  const q = query(
    collection(db, F03_COLLECTIONS.REMARKS),
    where('applicationId', '==', applicationId)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  return rows;
}

export async function softDeleteApplication(docId, reason, actor) {
  const appRef = doc(db, F03_COLLECTIONS.APPLICATIONS, docId);
  let appCode = docId;

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) throw new Error('Application not found.');
    const data = snap.data();
    appCode = data.applicationId || docId;

    if (data.registrationNumberNorm) {
      tx.delete(doc(db, F03_COLLECTIONS.KEYS, regNumberKey(data.registrationNumberNorm)));
    }
    tx.update(appRef, {
      isDeleted: true,
      deletedAt: serverTimestamp(),
      deletedBy: actorMeta(actor),
      deleteReason: sanitizeText(reason) || 'Soft deleted by Admin',
      updatedBy: actor?.uid || '',
      updatedByName: actor?.name || 'Staff',
      updatedAt: serverTimestamp(),
    });
  });

  await recordHistory({
    applicationId: docId,
    actionType: HISTORY_ACTIONS.SOFT_DELETED,
    previousValue: 'Active',
    newValue: 'Soft Deleted',
    description: `Soft deleted ${appCode}. Reason: ${sanitizeText(reason) || 'N/A'}`,
    actor,
  });
}

export async function restoreApplication(docId, actor) {
  const appRef = doc(db, F03_COLLECTIONS.APPLICATIONS, docId);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) throw new Error('Application not found.');
    const data = snap.data();
    const normReg = data.registrationNumberNorm || normalizeRegNumber(data.companyDetails?.registrationNumber);
    if (normReg) {
      const keyRef = doc(db, F03_COLLECTIONS.KEYS, regNumberKey(normReg));
      const keySnap = await tx.get(keyRef);
      if (keySnap.exists() && keySnap.data().docId !== docId) {
        throw new Error(`Cannot restore: another active application already exists for "${normReg}".`);
      }
      tx.set(keyRef, {
        docId,
        applicationId: data.applicationId || docId,
        registrationNumberNorm: normReg,
        restoredAt: serverTimestamp(),
      });
    }
    tx.update(appRef, {
      isDeleted: false,
      restoredAt: serverTimestamp(),
      restoredBy: actorMeta(actor),
      updatedBy: actor?.uid || '',
      updatedByName: actor?.name || 'Staff',
      updatedAt: serverTimestamp(),
    });
  });

  await recordHistory({
    applicationId: docId,
    actionType: HISTORY_ACTIONS.RESTORED,
    previousValue: 'Soft Deleted',
    newValue: 'Active',
    description: 'Restored soft-deleted application.',
    actor,
  });
}
