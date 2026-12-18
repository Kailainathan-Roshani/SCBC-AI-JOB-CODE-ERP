import { formatLkrFromMinor } from './financialCalculations.js';

export function formatLkr(minorUnits) {
  return formatLkrFromMinor(Number.isSafeInteger(minorUnits) ? minorUnits : 0, {
    includeSymbol: true,
  });
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFileName(name) {
  const clean = String(name || 'document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
  return clean || 'document';
}

export function buildDfmReferenceNumber(year, sequence) {
  const safeYear = Number.isInteger(year) ? year : new Date().getFullYear();
  const safeSeq = Number.isInteger(sequence) && sequence > 0 ? sequence : 1;
  return `DFM-${safeYear}-${String(safeSeq).padStart(5, '0')}`;
}

/**
 * Produces a UI-safe actor label (never exposes emails or Firebase UIDs).
 */
export function formatActorLabel(actorName, actorRole) {
  const cleanedName = String(actorName || '').trim();
  // Avoid leaking email addresses if an external profile accidentally stored one as displayName
  const safeName = cleanedName && !cleanedName.includes('@') ? cleanedName : null;
  if (safeName) return safeName;
  if (actorRole === 'admin') return 'Admin Reviewer';
  if (actorRole === 'staff') return 'Staff Officer';
  return 'Authorized User';
}
