const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Strict calendar date validation for YYYY-MM-DD strings.
 * Rejects impossible dates like 2026-02-30.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value.trim())) {
    return false;
  }
  const [y, m, d] = value.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Returns true if `dateStr` falls within `[startStr, endStr]` inclusively.
 */
export function isDateInRange(dateStr, startStr, endStr) {
  if (!isValidIsoDate(dateStr) || !isValidIsoDate(startStr) || !isValidIsoDate(endStr)) {
    return false;
  }
  return dateStr >= startStr && dateStr <= endStr;
}

/**
 * Converts Firestore Timestamp, Date, ISO string, or epoch ms to a Date instance (or null).
 */
export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const dt = value.toDate();
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (typeof value?.seconds === 'number') {
    const dt = new Date(value.seconds * 1000);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a timestamp or date for display.
 */
export function formatDateTime(value) {
  const dt = toDate(value);
  if (!dt) return '—';
  return dt.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats a YYYY-MM-DD date string cleanly for display.
 */
export function formatIsoDate(value) {
  if (!value) return '—';
  if (isValidIsoDate(value)) {
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString('en-LK', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    });
  }
  const dt = toDate(value);
  if (!dt) return String(value);
  return dt.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatMonitoringPeriod(startDate, endDate) {
  if (!startDate && !endDate) return 'Period not set';
  if (startDate && !endDate) return `${formatIsoDate(startDate)} —`;
  if (!startDate && endDate) return `— ${formatIsoDate(endDate)}`;
  return `${formatIsoDate(startDate)} – ${formatIsoDate(endDate)}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
