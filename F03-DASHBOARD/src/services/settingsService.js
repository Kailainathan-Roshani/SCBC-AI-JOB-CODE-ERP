import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { COLLECTION_NOTIFICATIONS, COLLECTION_SETTINGS } from '../utils/constants';
import { db, NOT_CONFIGURED_MESSAGE } from './firebase';
import { friendly, needDb, queueAudit, requireActiveStaff, withTimeout } from './ledger';

export function subscribeSettings(onData, onError) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  return onSnapshot(doc(db, COLLECTION_SETTINGS, 'main'), (snap) => onData(snap.exists() ? snap.data() : {}), (err) => onError(friendly(err)));
}

const SECTION_LABELS = {
  statusLabels: 'Status labels', companyTypes: 'Company types', docChecklist: 'Document checklist',
  maxFileMb: 'Max file size (MB)', regPrefixes: 'Registration prefixes', refFormat: 'Reference number format',
};
const show = (v) => (typeof v === 'object' ? JSON.stringify(v) : String(v));

/** Save settings and record exactly which sections changed in the audit log (same batch). */
export async function saveSettings(before, after, currentStaff) {
  const database = needDb();
  const actor = requireActiveStaff(currentStaff);
  const changed = Object.keys(SECTION_LABELS).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  if (!changed.length) return false;
  const batch = writeBatch(database);
  batch.set(doc(database, COLLECTION_SETTINGS, 'main'), { ...after, updatedAt: serverTimestamp(), updatedBy: actor });
  queueAudit(batch, {
    actor, action: 'Settings Changed',
    description: `Settings changed: ${changed.map((k) => SECTION_LABELS[k]).join(', ')}`,
    previousValue: changed.map((k) => `${SECTION_LABELS[k]}: ${show(before[k])}`).join('; ').slice(0, 1500),
    newValue: changed.map((k) => `${SECTION_LABELS[k]}: ${show(after[k])}`).join('; ').slice(0, 1500),
    changes: changed.map((k) => ({ field: SECTION_LABELS[k], from: show(before[k]).slice(0, 300), to: show(after[k]).slice(0, 300) })),
  });
  try { await withTimeout(batch.commit()); } catch (err) { throw friendly(err); }
  return true;
}

/* ---------- notifications (shared by everyone using this install; there are no per-user inboxes) ---------- */

export function subscribeNotifications(onData, onError) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_NOTIFICATIONS), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => {
    const x = d.data({ serverTimestamps: 'estimate' });
    return { id: d.id, ...x, createdAt: x.createdAt?.toDate?.() ?? null };
  })), (err) => onError(friendly(err)));
}

export async function markRead(id) {
  try { await updateDoc(doc(needDb(), COLLECTION_NOTIFICATIONS, id), { read: true }); } catch (err) { throw friendly(err); }
}

export async function markAllRead(list) {
  const unread = list.filter((n) => !n.read);
  if (!unread.length) return 0;
  const database = needDb();
  try {
    for (let i = 0; i < unread.length; i += 400) {
      const batch = writeBatch(database);
      unread.slice(i, i + 400).forEach((n) => batch.update(doc(database, COLLECTION_NOTIFICATIONS, n.id), { read: true }));
      await batch.commit();
    }
  } catch (err) { throw friendly(err); }
  return unread.length;
}

export async function clearNotifications(ids) {
  const database = needDb();
  try {
    for (let i = 0; i < ids.length; i += 400) {
      const batch = writeBatch(database);
      ids.slice(i, i + 400).forEach((id) => batch.delete(doc(database, COLLECTION_NOTIFICATIONS, id)));
      await batch.commit();
    }
  } catch (err) { throw friendly(err); }
}
