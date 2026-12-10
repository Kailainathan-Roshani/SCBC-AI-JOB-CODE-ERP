// All Firestore & Firebase Storage operations for the CUR module.
// UI components never call Firebase SDK directly.

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from 'firebase/storage';
import { db, storage } from '../../../firebase.js';
import {
  ACTIVITY_ACTIONS,
  ACTIVITY_COLLECTION,
  COLLECTION,
  COUNTER_COLLECTION,
  COUNTER_DOC_ID,
  DOC_TYPES,
  ROLES,
  STATUS,
} from '../constants.js';
import { toPayload } from '../utils/formModel.js';
import { clean } from '../utils/objectPath.js';
import { allocateReferenceNo } from '../utils/reference.js';
import { validateFile, validateForSubmit } from '../utils/validation.js';
import {
  canAdminReview,
  canCreate,
  canDeleteDraft,
  canEditForm,
  canSubmitApplication,
  canUpdatePayment,
  nextSubmitStatus,
  reviewActionForDecision,
  statusAfterReview,
  submitActionForStatus,
  trackingStepFor,
  validatePayment,
  validateReviewDecision,
  validateTracking,
} from '../utils/workflow.js';
import { buildStoragePath, executeSafeDocumentReplacement } from './documentReplacement.js';

export class CURError extends Error {
  constructor(message, errors = {}) {
    super(message);
    this.name = 'CURError';
    this.errors = errors;
  }
}

function assertFirebaseReady() {
  if (!db || !storage) {
    throw new CURError(
      'Firebase is not configured. Copy .env.example to .env and provide valid VITE_FIREBASE_* settings.',
    );
  }
}

const appRef = (id) => doc(db, COLLECTION, id);
const counterRef = () => doc(db, COUNTER_COLLECTION, COUNTER_DOC_ID);
const activityCol = () => collection(db, ACTIVITY_COLLECTION);
const stamp = (user) => ({ updatedAt: serverTimestamp(), updatedBy: user.uid });

export function buildActivityEntry({
  applicationId,
  referenceNo,
  ownerUid,
  action,
  fromStatus,
  toStatus,
  remarks = '',
  user,
}) {
  return {
    applicationId,
    referenceNo: referenceNo || '',
    ownerUid,
    action,
    fromStatus: fromStatus ?? null,
    toStatus,
    remarks: String(remarks || ''),
    performedBy: user.uid,
    performedByName: user.name || '',
    performedByRole: user.role,
    timestamp: serverTimestamp(),
  };
}

export function newApplicationId() {
  assertFirebaseReady();
  return doc(collection(db, COLLECTION)).id;
}

function docLabelFor(documentKey) {
  return DOC_TYPES.find((d) => d.key === documentKey)?.label || documentKey;
}

async function writeAtomicUpdate(app, user, updates, action, toStatus, remarks = '') {
  assertFirebaseReady();
  const batch = writeBatch(db);
  batch.update(appRef(app.id), {
    ...updates,
    status: toStatus,
    ...stamp(user),
  });
  batch.set(
    doc(activityCol()),
    buildActivityEntry({
      applicationId: app.id,
      referenceNo: app.referenceNo,
      ownerUid: app.createdBy,
      action,
      fromStatus: app.status,
      toStatus,
      remarks,
      user,
    }),
  );
  await batch.commit();
}

// ------------------------------------------------------------------ Reads

export async function getApplication(id) {
  assertFirebaseReady();
  const snap = await getDoc(appRef(id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export function subscribeApplications(user, onData, onError) {
  assertFirebaseReady();
  const base = collection(db, COLLECTION);
  const q =
    user.role === ROLES.ADMIN
      ? query(base, orderBy('createdAt', 'desc'))
      : query(base, where('createdBy', '==', user.uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

export function subscribeApplication(id, onData, onError) {
  assertFirebaseReady();
  return onSnapshot(
    appRef(id),
    (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError,
  );
}

export function subscribeApplicationActivity(applicationId, user, onData, onError) {
  assertFirebaseReady();
  const base = activityCol();
  // Staff query includes ownerUid constraint to satisfy Firestore security rules on list queries.
  const q =
    user.role === ROLES.ADMIN
      ? query(base, where('applicationId', '==', applicationId), orderBy('timestamp', 'asc'))
      : query(
          base,
          where('applicationId', '==', applicationId),
          where('ownerUid', '==', user.uid),
          orderBy('timestamp', 'asc'),
        );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

export function subscribeAllActivity(user, onData, onError) {
  assertFirebaseReady();
  const base = activityCol();
  const q =
    user.role === ROLES.ADMIN
      ? query(base, orderBy('timestamp', 'desc'), limit(100))
      : query(base, where('ownerUid', '==', user.uid), orderBy('timestamp', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

// ------------------------------------------------------------------ Staff Actions

export async function createApplication(id, user, form) {
  assertFirebaseReady();
  if (!canCreate(user)) {
    throw new CURError('Only authorized staff members can create CUR applications.');
  }

  const payload = clean(toPayload(form));
  const year = new Date().getFullYear();

  const referenceNo = await runTransaction(db, async (tx) => {
    const refNo = await allocateReferenceNo(tx, counterRef(), year);
    tx.set(appRef(id), {
      ...payload,
      referenceNo: refNo,
      status: STATUS.DRAFT,
      createdBy: user.uid,
      createdByName: user.name || '',
      createdAt: serverTimestamp(),
      ...stamp(user),
    });
    tx.set(
      doc(activityCol()),
      buildActivityEntry({
        applicationId: id,
        referenceNo: refNo,
        ownerUid: user.uid,
        action: ACTIVITY_ACTIONS.APPLICATION_CREATED,
        fromStatus: null,
        toStatus: STATUS.DRAFT,
        remarks: `Application ${refNo} created as Draft`,
        user,
      }),
    );
    return refNo;
  });

  return referenceNo;
}

export async function saveDraft(app, user, form) {
  if (!canEditForm(app, user)) {
    throw new CURError(
      'You can edit only your own applications while in Draft or Correction Required status.',
    );
  }
  await writeAtomicUpdate(
    app,
    user,
    clean(toPayload(form)),
    ACTIVITY_ACTIONS.APPLICATION_UPDATED,
    app.status,
    'Application details updated',
  );
}

export async function submitApplication(app, user, form) {
  if (!canSubmitApplication(app, user)) {
    throw new CURError('You cannot submit this application in its current state.');
  }
  const check = validateForSubmit(form);
  if (!check.ok) {
    throw new CURError(
      'Please complete all mandatory fields and required documents before submitting.',
      check.errors,
    );
  }

  const targetStatus = nextSubmitStatus();
  const action = submitActionForStatus(app.status);
  const isResubmit = action === ACTIVITY_ACTIONS.RESUBMITTED_FOR_VERIFICATION;
  const remarks = isResubmit
    ? 'Corrections completed and resubmitted for verification'
    : 'Submitted for verification';
  const timestampField = isResubmit
    ? { resubmittedAt: serverTimestamp() }
    : { submittedAt: serverTimestamp() };

  await writeAtomicUpdate(
    app,
    user,
    { ...clean(toPayload(form)), ...timestampField },
    action,
    targetStatus,
    remarks,
  );
}

export async function updatePayment(app, user, payment) {
  if (!canUpdatePayment(app, user)) {
    throw new CURError('Payment details cannot be updated for this application.');
  }
  const errors = validatePayment(payment);
  if (Object.keys(errors).length) {
    throw new CURError('Please fix the highlighted payment fields.', errors);
  }
  await writeAtomicUpdate(
    app,
    user,
    { payment: clean(payment) },
    ACTIVITY_ACTIONS.APPLICATION_UPDATED,
    app.status,
    `Payment details updated (${payment.status})`,
  );
}

export async function recordCustomsTracking(app, user, values) {
  const step = trackingStepFor(app, user);
  if (!step) {
    throw new CURError('No Customs tracking transition is permitted for this application.');
  }
  const errors = validateTracking(step, values);
  if (Object.keys(errors).length) {
    throw new CURError('Please fix the highlighted Customs tracking fields.', errors);
  }

  const existingTracking = app.customsTracking || {};
  const nextTracking = { ...existingTracking };
  for (const field of step.fields) {
    nextTracking[field.name] = String(values[field.name] ?? '').trim();
  }
  if (step.to === STATUS.PENDING_CUSTOMS_APPROVAL) {
    nextTracking.pendingApprovalAt = new Date().toISOString();
  }

  const remarks =
    step.to === STATUS.SUBMITTED_TO_CUSTOMS
      ? `Submitted to Customs (Ref: ${nextTracking.submissionRef}, Date: ${nextTracking.submittedDate})`
      : step.to === STATUS.PENDING_CUSTOMS_APPROVAL
        ? nextTracking.pendingApprovalRemarks || 'Marked as Pending Customs Approval'
        : `Completed with Customs Registration No: ${nextTracking.customsRegNo} (${nextTracking.completionDate})`;

  await writeAtomicUpdate(
    app,
    user,
    { customsTracking: clean(nextTracking) },
    step.action,
    step.to,
    remarks,
  );
}

export async function deleteDraftApplication(app, user) {
  assertFirebaseReady();
  if (!canDeleteDraft(app, user)) {
    throw new CURError('Only your own Draft applications can be deleted.');
  }
  const files = Object.values(app.documents || {}).flat().filter((f) => f?.path);
  await Promise.all(files.map((f) => deleteStoredFile(f.path).catch(() => {})));
  await deleteDoc(appRef(app.id));
}

// ------------------------------------------------------------------ Admin Actions

export async function reviewApplication(app, user, decision, remarks = '') {
  if (!canAdminReview(app, user)) {
    throw new CURError('This application is not awaiting verification or you lack Admin access.');
  }
  const errors = validateReviewDecision(decision, remarks);
  if (Object.keys(errors).length) {
    throw new CURError(Object.values(errors)[0], errors);
  }

  const trimmed = String(remarks || '').trim();
  const nextStatus = statusAfterReview(decision);
  const action = reviewActionForDecision(decision);
  const review = {
    reviewedBy: user.uid,
    reviewedByName: user.name || '',
    reviewedAt: serverTimestamp(),
    remarks: trimmed,
  };
  const logRemarks =
    decision === 'approve'
      ? trimmed || 'Approved for Customs submission'
      : trimmed;

  await writeAtomicUpdate(app, user, { review }, action, nextStatus, logRemarks);
}

// ------------------------------------------------------------------ Storage & Safe Documents

function mapStorageError(err) {
  const code = err?.code || '';
  if (code === 'storage/unauthorized') {
    return 'Storage access denied by security rules. Ensure the application is Draft or Correction Required and belongs to you.';
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return 'Firebase Storage bucket is not provisioned or configured. Check VITE_FIREBASE_STORAGE_BUCKET or use the Storage Emulator.';
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return 'Upload timed out or was cancelled. Check connectivity or Storage CORS settings.';
  }
  return `Storage operation failed${code ? ` (${code})` : ''}. Verify Firebase Storage configuration and try again.`;
}

export function uploadDocument({ applicationId, documentKey, file, user, onProgress }) {
  assertFirebaseReady();
  const problem = validateFile(file);
  if (problem) return Promise.reject(new CURError(problem));

  const path = buildStoragePath(applicationId, documentKey, file.name);
  const ref = storageRef(storage, path);
  const task = uploadBytesResumable(ref, file, { contentType: file.type });

  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const pct = snapshot.totalBytes
          ? Math.round((100 * snapshot.bytesTransferred) / snapshot.totalBytes)
          : 0;
        onProgress?.(pct);
      },
      (err) => reject(new CURError(mapStorageError(err))),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            documentKey,
            name: file.name,
            path,
            url,
            size: file.size,
            contentType: file.type,
            uploadedAt: new Date().toISOString(),
            uploadedBy: user.uid,
            uploadedByName: user.name || '',
          });
        } catch (err) {
          reject(new CURError(mapStorageError(err)));
        }
      },
    );
  });
}

export async function deleteStoredFile(path) {
  assertFirebaseReady();
  try {
    await deleteObject(storageRef(storage, path));
  } catch (err) {
    if (err?.code !== 'storage/object-not-found') throw err;
  }
}

export async function uploadAndSaveDocuments({
  app,
  user,
  documentKey,
  currentDocuments,
  files,
  multiple,
  onProgress,
}) {
  if (!canEditForm(app, user)) {
    throw new CURError('Documents can only be uploaded while Draft or Correction Required.');
  }
  const selected = Array.from(files || []).slice(0, multiple ? 10 : 1);
  if (!selected.length) return { documents: currentDocuments, cleanupWarning: '' };

  for (const file of selected) {
    const problem = validateFile(file);
    if (problem) throw new CURError(problem);
  }

  // If replacing an existing single-file slot via direct upload, use zero-data-loss replacement.
  const existing = Array.isArray(currentDocuments?.[documentKey]) ? currentDocuments[documentKey] : [];
  if (!multiple && existing.length > 0) {
    const res = await replaceDocument({
      app,
      user,
      documentKey,
      currentDocuments,
      targetItem: existing[0],
      file: selected[0],
      onProgress,
    });
    return { documents: res.documents, cleanupWarning: res.cleanupWarning };
  }

  const uploaded = [];
  try {
    for (const file of selected) {
      const meta = await uploadDocument({
        applicationId: app.id,
        documentKey,
        file,
        user,
        onProgress,
      });
      uploaded.push(meta);
    }

    const nextDocuments = {
      ...(currentDocuments || {}),
      [documentKey]: [...existing, ...uploaded],
    };

    const label = docLabelFor(documentKey);
    await writeAtomicUpdate(
      app,
      user,
      { documents: clean(nextDocuments) },
      ACTIVITY_ACTIONS.DOCUMENT_UPLOADED,
      app.status,
      `Uploaded ${uploaded.length} file(s) for ${label}: ${uploaded.map((u) => u.name).join(', ')}`,
    );

    return { documents: nextDocuments, cleanupWarning: '' };
  } catch (err) {
    // Clean up any newly uploaded objects if metadata persistence failed.
    await Promise.all(uploaded.map((u) => deleteStoredFile(u.path).catch(() => {})));
    throw err;
  }
}

export async function replaceDocument({
  app,
  user,
  documentKey,
  currentDocuments,
  targetItem,
  file,
  onProgress,
}) {
  if (!canEditForm(app, user)) {
    throw new CURError('Documents can only be replaced while Draft or Correction Required.');
  }
  const problem = validateFile(file);
  if (problem) throw new CURError(problem);

  const label = docLabelFor(documentKey);
  return executeSafeDocumentReplacement({
    applicationId: app.id,
    documentKey,
    currentDocuments,
    targetItem,
    file,
    onProgress,
    uploadFile: ({ applicationId, documentKey: key, file: f, onProgress: cb }) =>
      uploadDocument({ applicationId, documentKey: key, file: f, user, onProgress: cb }),
    commitMetadataAndActivity: ({ nextDocuments, oldItem, newMetadata }) =>
      writeAtomicUpdate(
        app,
        user,
        { documents: clean(nextDocuments) },
        ACTIVITY_ACTIONS.DOCUMENT_REPLACED,
        app.status,
        `Replaced ${label}: ${oldItem.name} -> ${newMetadata.name}`,
      ),
    deleteOldFile: (oldPath) => deleteStoredFile(oldPath),
  });
}

export async function deleteDocument({
  app,
  user,
  documentKey,
  currentDocuments,
  targetItem,
}) {
  if (!canEditForm(app, user)) {
    throw new CURError('Documents can only be deleted while Draft or Correction Required.');
  }
  const existing = Array.isArray(currentDocuments?.[documentKey]) ? currentDocuments[documentKey] : [];
  const nextDocuments = {
    ...(currentDocuments || {}),
    [documentKey]: existing.filter((it) => it.path !== targetItem.path),
  };

  const label = docLabelFor(documentKey);
  await writeAtomicUpdate(
    app,
    user,
    { documents: clean(nextDocuments) },
    ACTIVITY_ACTIONS.DOCUMENT_DELETED,
    app.status,
    `Deleted ${targetItem.name} from ${label}`,
  );

  let cleanupWarning = '';
  try {
    await deleteStoredFile(targetItem.path);
  } catch (err) {
    cleanupWarning =
      `Document reference "${targetItem.name}" was removed, ` +
      `but the file could not be deleted from storage: ${err?.message || 'cleanup error'}.`;
  }

  return { documents: nextDocuments, cleanupWarning };
}
