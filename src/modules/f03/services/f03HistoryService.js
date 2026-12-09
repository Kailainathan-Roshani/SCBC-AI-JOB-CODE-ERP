import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/firebase.js';
import { F03_COLLECTIONS } from '../utils/f03Constants.js';
import { sanitizeText } from '../utils/f03Validation.js';

export async function recordHistory({
  applicationId,
  actionType,
  previousValue = null,
  newValue = null,
  description = '',
  actor,
}) {
  if (!applicationId) return;
  try {
    await addDoc(collection(db, F03_COLLECTIONS.HISTORY), {
      applicationId,
      actionType,
      previousValue: previousValue ?? null,
      newValue: newValue ?? null,
      description: sanitizeText(description),
      performedBy: actor?.uid || '',
      performedByName: actor?.name || 'Staff',
      performedByRole: actor?.role || 'staff',
      timestamp: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[F03] History log write skipped:', err?.message || err);
  }
}

export async function listApplicationHistory(applicationId) {
  if (!applicationId) return [];
  const q = query(
    collection(db, F03_COLLECTIONS.HISTORY),
    where('applicationId', '==', applicationId)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
  return rows;
}

export async function listAllHistory(maxItems = 120) {
  const q = query(
    collection(db, F03_COLLECTIONS.HISTORY),
    orderBy('timestamp', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
