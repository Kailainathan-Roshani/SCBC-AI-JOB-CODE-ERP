import {
  collection, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, where, writeBatch,
} from 'firebase/firestore';
import {
  COLLECTION_APPS, COLLECTION_AUDIT, COLLECTION_HISTORY, COLLECTION_SETTINGS, DOC_LABEL, formatRefNo, requiredDocsFor,
} from '../utils/constants';
import { todayStr } from '../utils/validators';
import { buildHistoryEntries } from '../utils/historyDiff';
import { fromSnapshot, toPayload } from '../utils/model';
import { db, NOT_CONFIGURED_MESSAGE } from './firebase';
import { deleteFile, putFile } from './documentStore';
import {
  friendly, needDb, queueApplicationEvents, requireActiveStaff, withTimeout,
} from './ledger';

/* ---------- live subscriptions ---------- */

export function subscribeApplications(onData, onError) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_APPS), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map(fromSnapshot)), (err) => onError(friendly(err)));
}

const toTs = (d) => {
  const x = d.data({ serverTimestamps: 'estimate' });
  return { id: d.id, ...x, createdAt: x.createdAt?.toDate?.() ?? null };
};

export function subscribeRecentHistory(onData, onError, max = 300) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_HISTORY), orderBy('createdAt', 'desc'), limit(max));
  return onSnapshot(q, (snap) => onData(snap.docs.map(toTs)), (err) => onError(friendly(err)));
}

/** Full history of one application (sorted on the client, so no composite index is needed). */
export function subscribeApplicationHistory(applicationId, onData, onError) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_HISTORY), where('applicationId', '==', applicationId));
  return onSnapshot(q, (snap) => onData(snap.docs.map(toTs).sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))), (err) => onError(friendly(err)));
}

export function subscribeAudit(onData, onError, max = 500) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_AUDIT), orderBy('createdAt', 'desc'), limit(max));
  return onSnapshot(q, (snap) => onData(snap.docs.map(toTs)), (err) => onError(friendly(err)));
}

/* ---------- checks ---------- */

/** True when another (non-deleted) application already uses this registration number. */
export async function isRegNoTaken(regNoKey, excludeId = null) {
  if (!regNoKey) return false;
  try {
    const snap = await getDocs(query(collection(needDb(), COLLECTION_APPS), where('company.regNoKey', '==', regNoKey)));
    return snap.docs.some((d) => d.id !== excludeId && d.data().deleted !== true);
  } catch (err) { throw friendly(err); }
}

/** A fresh Firestore document id, available before the first save so documents can be filed under it. */
export const newApplicationId = () => doc(collection(needDb(), COLLECTION_APPS)).id;

const missingFor = (status, docs) => {
  if (status === 'Draft') return [];
  const have = new Set(docs.map((d) => d.category));
  return requiredDocsFor(status).filter((c) => !have.has(c)).map((c) => DOC_LABEL[c]);
};

/* ---------- writes (every one is attributed to the selected staff member) ---------- */

/**
 * Create or update an application. History, audit log and notifications are written in the same
 * batch (edit) or transaction (create, which also allocates the reference number).
 */
export async function saveApplication({ id, before, form, docs, staff }) {
  const database = needDb();
  const actor = requireActiveStaff(staff);
  const payload = toPayload(form);

  const kept = docs.filter((d) => !d.removed).map((d) => ({
    id: d.id, category: d.category, fileName: d.fileName, size: d.size, type: d.type,
    uploadedAt: d.uploadedAt || new Date().toISOString(), storage: 'browser',
    uploadedBy: d.uploadedBy || { id: actor.id, name: actor.name },
  }));
  const added = docs.filter((d) => !d.removed && d.file);
  const removed = docs.filter((d) => d.removed && !d.file);
  const addedMeta = kept.filter((m) => added.some((a) => a.id === m.id));
  const removedMeta = removed.map((d) => ({ category: d.category, fileName: d.fileName }));

  const full = { ...payload, documents: kept };
  const events = buildHistoryEntries(before, full, addedMeta, removedMeta);
  const missingDocs = missingFor(full.status, kept);

  const stored = [];
  try {
    for (const d of added) { await putFile(id, d.id, d.file); stored.push(d.id); }
    const ref = doc(database, COLLECTION_APPS, id);
    if (before) {
      const batch = writeBatch(database);
      batch.update(ref, { ...full, updatedBy: actor, updatedAt: serverTimestamp() });
      queueApplicationEvents(batch, { actor, applicationId: id, companyName: full.company.name, events, missingDocs });
      await withTimeout(batch.commit());
    } else {
      const year = new Date().getFullYear();
      const counterRef = doc(database, COLLECTION_SETTINGS, `counter-${year}`);
      await withTimeout(runTransaction(database, async (tx) => {
        const snap = await tx.get(counterRef);
        const next = (snap.exists() ? snap.data().next : 0) + 1;
        tx.set(counterRef, { next });
        tx.set(ref, {
          ...full, refNo: formatRefNo(next, year), applicationDate: todayStr(), deleted: false,
          createdBy: actor, updatedBy: actor, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        queueApplicationEvents(tx, { actor, applicationId: id, companyName: full.company.name, events, missingDocs });
      }));
    }
  } catch (err) {
    await Promise.allSettled(stored.map((docId) => deleteFile(id, docId)));
    throw friendly(err);
  }
  await Promise.allSettled(removed.map((d) => deleteFile(id, d.id)));
  return id;
}

/** Manual status change from the View page (caller has already validated the target status). */
export async function changeStatus(app, newStatus, staff) {
  const database = needDb();
  const actor = requireActiveStaff(staff);
  const batch = writeBatch(database);
  batch.update(doc(database, COLLECTION_APPS, app.id), { status: newStatus, updatedBy: actor, updatedAt: serverTimestamp() });
  const events = buildHistoryEntries(app, { ...app, status: newStatus }).filter((e) => ['status_changed', 'approval', 'completion'].includes(e.action));
  queueApplicationEvents(batch, { actor, applicationId: app.id, companyName: app.company.name, events, missingDocs: missingFor(newStatus, app.documents) });
  try { await withTimeout(batch.commit()); } catch (err) { throw friendly(err); }
}

const simpleEvent = (action, description) => [{ action, description, previousStatus: null, newStatus: null, previousValue: null, newValue: null, changes: [] }];

/** Soft delete: flagged, not removed, so it can be restored. */
export async function softDeleteApplication(app, staff) {
  const database = needDb();
  const actor = requireActiveStaff(staff);
  const batch = writeBatch(database);
  batch.update(doc(database, COLLECTION_APPS, app.id), { deleted: true, deletedAt: serverTimestamp(), updatedBy: actor, updatedAt: serverTimestamp() });
  queueApplicationEvents(batch, { actor, applicationId: app.id, companyName: app.company.name, events: simpleEvent('deleted', 'Application deleted (can be restored)') });
  try { await withTimeout(batch.commit()); } catch (err) { throw friendly(err); }
}

export async function restoreApplication(app, staff) {
  const database = needDb();
  const actor = requireActiveStaff(staff);
  if (app.company.regNoKey && await isRegNoTaken(app.company.regNoKey, app.id)) {
    throw new Error('Another active application already uses this registration number, so this record cannot be restored.');
  }
  const batch = writeBatch(database);
  batch.update(doc(database, COLLECTION_APPS, app.id), { deleted: false, deletedAt: null, updatedBy: actor, updatedAt: serverTimestamp() });
  queueApplicationEvents(batch, { actor, applicationId: app.id, companyName: app.company.name, events: simpleEvent('restored', 'Application restored') });
  try { await withTimeout(batch.commit()); } catch (err) { throw friendly(err); }
}
