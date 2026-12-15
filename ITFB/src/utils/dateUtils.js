/**
 * Converts Firestore Timestamp, serialized { seconds, nanoseconds }, Date, or string to Date | null.
 */
export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value.toDate === 'function') {
    const converted = value.toDate();
    return Number.isNaN(converted.getTime()) ? null : converted;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    const ms = value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6);
    const converted = new Date(ms);
    return Number.isNaN(converted.getTime()) ? null : converted;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const converted = new Date(value);
    return Number.isNaN(converted.getTime()) ? null : converted;
  }
  return null;
}

export function formatDate(value) {
  const date = toDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toInputDate(value) {
  const date = toDate(value);
  if (!date) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isWithinDateRange(value, fromStr, toStr) {
  if (!fromStr && !toStr) return true;
  const target = toDate(value);
  if (!target) return false;

  if (fromStr) {
    const from = new Date(`${fromStr}T00:00:00`);
    if (!Number.isNaN(from.getTime()) && target < from) return false;
  }
  if (toStr) {
    const to = new Date(`${toStr}T23:59:59.999`);
    if (!Number.isNaN(to.getTime()) && target > to) return false;
  }
  return true;
}
