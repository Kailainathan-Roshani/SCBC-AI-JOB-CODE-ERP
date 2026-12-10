// Atomic CUR-YYYY-XXXX reference number helpers (backed by counters/cur_applications).

export function formatReferenceNo(year, seq) {
  const y = Number(year);
  const n = Number(seq);
  if (!Number.isInteger(y) || y < 2000) {
    throw new Error('Invalid reference year.');
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new Error('Invalid reference sequence.');
  }
  return `CUR-${y}-${String(n).padStart(4, '0')}`;
}

// Pure transaction allocator used inside Firestore runTransaction and testable with mock transactions.
export async function allocateReferenceNo(tx, counterRef, year = new Date().getFullYear()) {
  const snap = await tx.get(counterRef);
  let nextSeq = 1;
  if (snap.exists()) {
    const data = snap.data() || {};
    if (data.year === year) {
      nextSeq = Number(data.value || 0) + 1;
    } else if (Number(data.year || 0) < year) {
      nextSeq = 1;
    } else {
      throw new Error(`Counter year (${data.year}) is ahead of system year (${year}).`);
    }
  }
  tx.set(counterRef, { year, value: nextSeq });
  return formatReferenceNo(year, nextSeq);
}
