import { collection, doc, serverTimestamp } from 'firebase/firestore';
import {
  COLLECTION_AUDIT, COLLECTION_HISTORY, COLLECTION_NOTIFICATIONS, EVENT_TO_AUDIT,
} from '../utils/constants';
import { db, NOT_CONFIGURED_MESSAGE } from './firebase';

export function needDb() {
  if (!db) throw new Error(NOT_CONFIGURED_MESSAGE);
  return db;
}

const WRITE_TIMEOUT_MS = 20000;
export function withTimeout(promise) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('The server did not confirm the save. Check your internet connection and look at the record before trying again.')), WRITE_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export const friendly = (err) => {
  if (err?.code === 'permission-denied') return new Error('Firestore refused the request (permission-denied). Check firestore.rules and that they are deployed.');
  if (err?.code === 'unavailable') return new Error('Firestore is unreachable. Check your internet connection.');
  return err instanceof Error ? err : new Error(String(err));
};

/** Staff-attributed actions need a selected, active staff member. (Working As is NOT authentication.) */
export function requireActiveStaff(staff) {
  if (!staff) throw new Error('Select who you are working as (bottom of the sidebar) before doing this.');
  if (staff.status !== 'Active') throw new Error(`${staff.fullName || 'This staff member'} is inactive. Select an active staff member under Working As.`);
  return { id: staff.id, name: staff.fullName };
}

/**
 * Add an audit-log entry. `w` is a WriteBatch or a Transaction (both have .set).
 * Audit entries are append-only by the security rules, but without authentication they are NOT tamper-proof.
 */
export function queueAudit(w, { actor, action, applicationId = null, companyName = null, description, previousValue = null, newValue = null, changes = [] }) {
  const ref = doc(collection(needDb(), COLLECTION_AUDIT));
  w.set(ref, {
    staffId: actor?.id ?? null,
    staffName: actor?.name ?? 'System (no staff selected)',
    action, applicationId, companyName, description, previousValue, newValue, changes, createdAt: serverTimestamp(),
  });
}

export function queueNotification(w, { actor, type, title, message, applicationId = null, companyName = null }) {
  const ref = doc(collection(needDb(), COLLECTION_NOTIFICATIONS));
  w.set(ref, {
    type, title, message, applicationId, companyName, read: false,
    createdBy: actor ? { id: actor.id, name: actor.name } : null, createdAt: serverTimestamp(),
  });
}

/** Notifications that go with a set of application events. */
function notificationsFor(events, companyName) {
  const out = [];
  const nm = companyName || 'An application';
  for (const e of events) {
    if (e.action === 'created') out.push({ type: 'created', title: 'New F03 Application Created', message: `${nm} was added.` });
    if (e.action === 'status_changed') {
      out.push({ type: 'status', title: 'Application Status Changed', message: `${nm}: ${e.previousStatus} → ${e.newStatus}.` });
      if (e.newStatus === 'Resubmission Required') out.push({ type: 'resubmission', title: 'Application Requires Resubmission', message: `${nm} needs corrections before resubmission.` });
      if (e.newStatus === 'Approved') out.push({ type: 'approved', title: 'Application Approved', message: `${nm} was approved by the ROC.` });
    }
    if (e.action === 'completion') out.push({ type: 'completed', title: 'Application Completed', message: `${nm} is completed.` });
  }
  return out;
}

/**
 * Write the application-history, audit and notification records for one change, in the SAME batch/transaction
 * as the business change, so they are saved (or fail) together.
 */
export function queueApplicationEvents(w, { actor, applicationId, companyName, events, missingDocs = [] }) {
  for (const e of events) {
    w.set(doc(collection(needDb(), COLLECTION_HISTORY)), {
      applicationId, companyName, action: e.action, description: e.description,
      previousStatus: e.previousStatus, newStatus: e.newStatus,
      staffId: actor.id, staffName: actor.name, createdAt: serverTimestamp(),
    });
    queueAudit(w, {
      actor, action: EVENT_TO_AUDIT[e.action], applicationId, companyName, description: e.description,
      previousValue: e.previousValue, newValue: e.newValue, changes: e.changes || [],
    });
  }
  for (const n of notificationsFor(events, companyName)) queueNotification(w, { actor, applicationId, companyName, ...n });
  if (missingDocs.length) {
    queueNotification(w, {
      actor, applicationId, companyName, type: 'missing_document', title: 'Required Document Missing',
      message: `${companyName || 'An application'} is missing: ${missingDocs.join(', ')}.`,
    });
  }
}
