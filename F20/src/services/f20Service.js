// All Firestore / Storage operations for F20. Components never call Firebase SDK directly.
import {
  collection, deleteDoc, doc, getDoc, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, where, writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from '../firebase/firebase.js';
import { ACTIVITY_COLLECTION, COLLECTION, DEMO_MODE, ROLES, STATUS } from '../constants/f20Constants.js';
import { toPayload } from '../utils/formModel.js';
import { clean } from '../utils/objectPath.js';
import { validateFile, validateForSubmit } from '../utils/validation.js';
import {
  canAdminReview, canCompleteApplication, canCreate, canDeleteDraft, canEditForm, canStartReview,
  nextSubmitStatus, statusAfterReviewDecision, validateReviewDecision,
} from '../utils/workflow.js';

export class F20Error extends Error {
  constructor(message, errors = {}) {
    super(message);
    this.name = 'F20Error';
    this.errors = errors;
  }
}


const appRef = (id) => doc(db, COLLECTION, id);
const historyCol = (id) => collection(db, COLLECTION, id, 'history');
const activityCol = () => collection(db, ACTIVITY_COLLECTION);
const stamp = (user) => ({ updatedAt: serverTimestamp(), updatedBy: user.uid });

const historyEntry = (user, action, fromStatus, toStatus, comment = '') => ({
  action,
  fromStatus: fromStatus ?? null,
  toStatus,
  comment,
  by: user.uid,
  byName: user.name || '',
  byRole: user.role,
  at: serverTimestamp(),
});

const activityEntry = (appId, refNo, ownerUid, user, action, fromStatus, toStatus, comment = '') => ({
  appId,
  refNo: refNo || '',
  ownerUid,
  actorUid: user.uid,
  actorName: user.name || '',
  actorRole: user.role,
  action,
  fromStatus: fromStatus ?? null,
  toStatus,
  comment,
  at: serverTimestamp(),
});

export const newApplicationId = () => {
  return doc(collection(db, COLLECTION)).id;
};

async function nextRefNo() {
  const year = new Date().getFullYear();
  const counter = doc(db, 'counters', `f20_${year}`);
  const n = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counter);
    const next = (snap.exists() ? snap.data().value : 0) + 1;
    tx.set(counter, { value: next });
    return next;
  });
  return `F20-${year}-${String(n).padStart(5, '0')}`;
}

async function writeAtomicUpdate(app, user, updates, action, toStatus, comment = '') {
  const batch = writeBatch(db);
  batch.update(appRef(app.id), { ...updates, status: toStatus, ...stamp(user) });
  batch.set(doc(historyCol(app.id)), historyEntry(user, action, app.status, toStatus, comment));
  batch.set(doc(activityCol()), activityEntry(app.id, app.refNo, app.createdBy, user, action, app.status, toStatus, comment));
  await batch.commit();
}

// ------------------------------------------------------------------ reads
export async function getApplication(id) {
 
  const snap = await getDoc(appRef(id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export function subscribeApplications(user, onData, onError) {
  
  const base = collection(db, COLLECTION);
  const q = DEMO_MODE ? query(base, where('demo', '==', true), orderBy('createdAt', 'desc')) : user.role === ROLES.ADMIN
    ? query(base, orderBy('createdAt', 'desc'))
    : query(base, where('createdBy', '==', user.uid), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

export function subscribeApplication(id, onData, onError) {
  
  return onSnapshot(appRef(id), (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data() } : null), onError);
}

export function subscribeHistory(id, onData, onError) {
  
  return onSnapshot(
    query(historyCol(id), orderBy('at', 'asc')),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError,
  );
}

export function subscribeActivity(user, onData, onError) {
  
  const base = activityCol();
  const q = user.role === ROLES.ADMIN
    ? query(base, orderBy('at', 'desc'), limit(100))
    : query(base, where('ownerUid', '==', user.uid), orderBy('at', 'desc'), limit(100));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

// ----------------------------------------------------------------- staff
export async function createApplication(id, user, form) {
  
  if (!canCreate(user)) throw new F20Error('Only staff members can create F20 applications.');
  const refNo = await nextRefNo();
  const batch = writeBatch(db);
  batch.set(appRef(id), {
    ...clean(toPayload(form)),
    ...(DEMO_MODE ? { demo: true } : {}),
    refNo,
    status: STATUS.DRAFT,
    createdBy: user.uid,
    createdByName: user.name || '',
    createdAt: serverTimestamp(),
    ...stamp(user),
  });
  batch.set(doc(historyCol(id)), historyEntry(user, 'Application Created', null, STATUS.DRAFT, `Draft ${refNo} created`));
  batch.set(doc(activityCol()), activityEntry(id, refNo, user.uid, user, 'Application Created', null, STATUS.DRAFT, `Draft ${refNo} created`));
  await batch.commit();
  return refNo;
}

export async function saveDraft(app, user, form) {
 
  if (!canEditForm(app, user)) {
    throw new F20Error('You can edit only your own applications while in Draft or Correction Required status.');
  }
  await writeAtomicUpdate(app, user, clean(toPayload(form)), 'Information Updated', app.status, 'Application draft details updated');
}

export async function updateDocuments(app, user, documents, note = 'Documents updated') {
  
  if (!canEditForm(app, user)) {
    throw new F20Error('Documents can only be modified while the application is Draft or Correction Required.');
  }
  await writeAtomicUpdate(app, user, { documents: clean(documents) }, 'Document Updated', app.status, note);
}

export async function submitApplication(app, user, form) {
 
  if (!canEditForm(app, user)) throw new F20Error('You cannot submit this application.');
  const check = validateForSubmit(form);
  if (!check.ok) throw new F20Error('Please complete all required fields and supporting documents.', check.errors);

  const targetStatus = nextSubmitStatus(app.status);
  const action = targetStatus === STATUS.RESUBMITTED ? 'Application Resubmitted' : 'Application Submitted';
  const comment = targetStatus === STATUS.RESUBMITTED
    ? 'Corrections completed and resubmitted for review'
    : 'Submitted for administrative review';
  const stampField = targetStatus === STATUS.RESUBMITTED
    ? { resubmittedAt: serverTimestamp() }
    : { submittedAt: serverTimestamp() };

  await writeAtomicUpdate(app, user, { ...clean(toPayload(form)), ...stampField }, action, targetStatus, comment);
}

export async function deleteDraftApplication(app, user) {

  if (!canDeleteDraft(app, user)) throw new F20Error('Only your own Draft applications can be deleted.');
  const files = Object.values(app.documents || {}).flat().filter((f) => f?.path);
  await Promise.all(files.map((f) => deleteStoredFile(f.path).catch(() => {})));
  await deleteDoc(appRef(app.id));
}

// ----------------------------------------------------------------- admin
export async function startReview(app, user) {
  
  if (!canStartReview(app, user)) throw new F20Error('This application is not ready to start review.');
  const review = {
    ...(app.review || {}),
    reviewedBy: user.uid,
    reviewedByName: user.name || '',
    reviewedAt: serverTimestamp(),
  };
  await writeAtomicUpdate(app, user, { review }, 'Review Started', STATUS.UNDER_REVIEW, 'Administrative review started');
}

export async function reviewApplication(app, user, decision, comments = '') {
  
  if (!canAdminReview(app, user)) throw new F20Error('This application is not in a reviewable state.');
  const errors = validateReviewDecision(decision, comments);
  if (Object.keys(errors).length) throw new F20Error(Object.values(errors)[0], errors);

  const nextStatus = statusAfterReviewDecision(decision);
  const trimmed = comments.trim();
  const actionMap = {
    approve: 'Application Approved',
    correction: 'Correction Requested',
    reject: 'Application Rejected',
  };
  const defaultNote = decision === 'approve' ? 'Approved by Admin / Senior Officer' : trimmed;
  const review = {
    reviewedBy: user.uid,
    reviewedByName: user.name || '',
    reviewedAt: serverTimestamp(),
    comments: trimmed,
  };
  await writeAtomicUpdate(app, user, { review }, actionMap[decision], nextStatus, defaultNote);
}

export async function completeApplication(app, user, completionNote = '') {
  
  if (!canCompleteApplication(app, user)) throw new F20Error('Only Approved applications can be marked Completed.');
  const trimmed = completionNote.trim() || 'Marked completed per SOP workflow';
  await writeAtomicUpdate(
    app,
    user,
    {
      completedBy: user.uid,
      completedByName: user.name || '',
      completedAt: serverTimestamp(),
      completionNote: trimmed,
    },
    'Application Completed',
    STATUS.COMPLETED,
    trimmed,
  );
}

function mapStorageError(err) {
  const code = err?.code || '';
  if (code === 'storage/unauthorized') return 'Upload rejected by Storage security rules. Ensure the record is Draft or Correction Required.';
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return 'Firebase Storage bucket is not provisioned or configured. Check VITE_FIREBASE_STORAGE_BUCKET or use the local Storage Emulator.';
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return 'Upload timed out or was cancelled. Check network/CORS or use the local Storage Emulator.';
  }
  return `Upload failed${code ? ` (${code})` : ''}. Verify Firebase Storage is enabled and try again.`;
}

// ------------------------------------------------------------- documents
export function uploadDocument({ appId, category, file, user, onProgress }) {
  
  
  const problem = validateFile(file);
  if (problem) return Promise.reject(new F20Error(problem));
  const safeName = file.name.replace(/[^\w.-]+/g, '_');
  const path = `f20/${appId}/${category}/${Date.now()}_${safeName}`;
  const task = uploadBytesResumable(storageRef(storage, path), file, { contentType: file.type });
  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (s) => onProgress?.(s.totalBytes ? Math.round((100 * s.bytesTransferred) / s.totalBytes) : 0),
      (err) => reject(new F20Error(mapStorageError(err))),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            category,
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
          reject(new F20Error(mapStorageError(err)));
        }
      },
    );
  });
}

export async function deleteStoredFile(path) {
  
  try {
    await deleteObject(storageRef(storage, path));
  } catch (e) {
    if (e.code !== 'storage/object-not-found') throw e;
  }
}
