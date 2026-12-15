import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS, requireFirestore } from '../firebase.js';

function detectCounterField(data) {
  if (!data || typeof data !== 'object') return 'seq';
  for (const key of ['seq', 'count', 'lastNumber', 'lastSeq', 'current', 'value']) {
    if (typeof data[key] === 'number') {
      return key;
    }
  }
  return 'seq';
}

export function formatItfbReferenceNumber(year, sequenceNumber) {
  return `ITFB-${year}-${String(sequenceNumber).padStart(4, '0')}`;
}

/**
 * Allocates the next ITFB reference number inside an active Firestore transaction
 * using `counters/itfb_YYYY`, preserving any existing counter document fields.
 */
export async function allocateReferenceInTransaction(tx, db, year = new Date().getFullYear()) {
  const counterId = `itfb_${year}`;
  const counterRef = doc(db, COLLECTIONS.COUNTERS, counterId);
  const snap = await tx.get(counterRef);
  const existing = snap.exists() ? snap.data() : null;
  const fieldKey = detectCounterField(existing);
  const currentValue = existing ? Number(existing[fieldKey] || 0) : 0;
  const nextSeq = currentValue + 1;

  tx.set(
    counterRef,
    {
      [fieldKey]: nextSeq,
      year,
      module: 'ITFB',
      updatedAt: serverTimestamp(),
      ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );

  return {
    counterId,
    sequence: nextSeq,
    year,
    referenceNumber: formatItfbReferenceNumber(year, nextSeq),
  };
}

/**
 * Standalone helper to allocate a reference number atomically.
 */
export async function allocateReferenceNumber(year = new Date().getFullYear()) {
  const db = requireFirestore();
  return runTransaction(db, async (tx) => allocateReferenceInTransaction(tx, db, year));
}
