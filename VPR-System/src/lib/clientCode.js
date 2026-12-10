import { doc, runTransaction } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

/**
 * Generates an atomic sequential client code in format VPR-YYYY-0001
 * via Firestore transaction on counters/vpr_{year}.
 */
export async function generateClientCode() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase is not configured. Please update your .env file with valid VITE_FIREBASE_* credentials.'
    );
  }

  const year = new Date().getFullYear();
  const counterId = `vpr_${year}`;
  const counterRef = doc(db, 'counters', counterId);

  const nextSeq = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(counterRef);
    const currentSeq = snap.exists() ? Number(snap.data().seq || 0) : 0;
    const seq = currentSeq + 1;
    transaction.set(counterRef, { id: counterId, seq }, { merge: true });
    return seq;
  });

  return `VPR-${year}-${String(nextSeq).padStart(4, '0')}`;
}
