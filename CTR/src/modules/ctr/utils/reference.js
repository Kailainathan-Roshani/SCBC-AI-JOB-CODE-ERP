import { CTR_REFERENCE_PREFIX } from '../constants';

export function formatCtrReference(year, sequenceNumber) {
  const safeYear = Number.isInteger(year) ? year : new Date().getFullYear();
  const safeSeq = Math.max(1, Math.floor(Number(sequenceNumber) || 1));
  return `${CTR_REFERENCE_PREFIX}-${safeYear}-${String(safeSeq).padStart(4, '0')}`;
}

export function isValidCtrReference(referenceNumber) {
  if (typeof referenceNumber !== 'string') return false;
  return /^CTR-\d{4}-\d{4,}$/.test(referenceNumber.trim());
}
