import { collection, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';
import { COLLECTION_SETTINGS, COLLECTION_STAFF } from '../utils/constants';
import { db, NOT_CONFIGURED_MESSAGE } from './firebase';
import {
  friendly, needDb, queueAudit, queueNotification, requireActiveStaff, withTimeout,
} from './ledger';

export function subscribeStaff(onData, onError) {
  if (!db) { onError(new Error(NOT_CONFIGURED_MESSAGE)); return () => {}; }
  const q = query(collection(db, COLLECTION_STAFF), orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => {
    const x = d.data({ serverTimestamps: 'estimate' });
    return { id: d.id, ...x, dateAdded: x.dateAdded?.toDate?.() ?? null };
  })), (err) => onError(friendly(err)));
}

const clean = (v) => String(v ?? '').trim();
const FIELD_LABELS = { fullName: 'Full name', employeeId: 'Employee ID', designation: 'Designation', phone: 'Phone', email: 'Email', status: 'Status' };

/**
 * Add a staff member. The very first staff member can be added with nobody selected (there is nobody to select yet);
 * after that an active "Working As" staff member is required so the audit log can say who added them.
 */
export async function addStaff(values, currentStaff, existingCount) {
  const database = needDb();
  const actor = existingCount === 0 && !currentStaff ? null : requireActiveStaff(currentStaff);
  const data = {
    fullName: clean(values.fullName), employeeId: clean(values.employeeId), designation: clean(values.designation),
    phone: clean(values.phone), email: clean(values.email),
  };
  const counterRef = doc(database, COLLECTION_SETTINGS, 'staffCounter');
  let newId;
  try {
    await withTimeout(runTransaction(database, async (tx) => {
      const snap = await tx.get(counterRef);
      const next = (snap.exists() ? snap.data().next : 0) + 1;
      newId = `STF-${String(next).padStart(4, '0')}`;
      tx.set(counterRef, { next });
      tx.set(doc(database, COLLECTION_STAFF, newId), {
        ...data, status: 'Active', dateAdded: serverTimestamp(), createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      queueAudit(tx, { actor, action: 'Staff Added', description: `Staff added: ${data.fullName} (${newId}${data.designation ? `, ${data.designation}` : ''})`, newValue: data.fullName });
      queueNotification(tx, { actor, type: 'staff_added', title: 'New Staff Member Added', message: `${data.fullName} was added to the staff directory.` });
    }));
  } catch (err) { throw friendly(err); }
  return newId;
}

/** Edit details or activate / deactivate. `changes` holds only the fields being changed. */
export async function updateStaff(person, changes, currentStaff) {
  const database = needDb();
  const actor = requireActiveStaff(currentStaff);
  const next = {};
  for (const [k, v] of Object.entries(changes)) next[k] = k === 'status' ? v : clean(v);
  const diffs = Object.entries(next).filter(([k, v]) => (person[k] ?? '') !== v);
  if (!diffs.length) return false;
  const batch = writeBatch(database);
  batch.update(doc(database, COLLECTION_STAFF, person.id), { ...next, updatedAt: serverTimestamp() });
  const deactivated = next.status === 'Inactive' && person.status !== 'Inactive';
  const activated = next.status === 'Active' && person.status !== 'Active';
  const list = diffs.map(([k, v]) => ({ field: FIELD_LABELS[k] || k, from: String(person[k] ?? ''), to: v }));
  queueAudit(batch, {
    actor,
    action: deactivated ? 'Staff Deactivated' : 'Staff Updated',
    description: deactivated ? `Staff deactivated: ${person.fullName}` : activated ? `Staff activated: ${person.fullName}` : `Staff updated: ${person.fullName} (${list.map((c) => c.field).join(', ')})`,
    previousValue: list.map((c) => `${c.field}: ${c.from || '—'}`).join('; '),
    newValue: list.map((c) => `${c.field}: ${c.to || '—'}`).join('; '),
    changes: list,
  });
  try { await withTimeout(batch.commit()); } catch (err) { throw friendly(err); }
  return true;
}

