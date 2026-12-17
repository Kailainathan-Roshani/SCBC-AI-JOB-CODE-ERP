import { IDENTIFICATION_TYPE } from '../constants/statuses';

export function formatLkr(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `LKR ${safe.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function toJsDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value?.seconds === 'number') {
    const d = new Date(value.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value) {
  const date = toJsDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatDateTime(value) {
  const date = toJsDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '0 B';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function getIdentificationDisplay(app) {
  if (!app) return '—';
  if (app.identificationType === IDENTIFICATION_TYPE.PASSPORT) {
    return app.passportNumber ? `Passport: ${app.passportNumber}` : '—';
  }
  return app.nicNumber ? `NIC: ${app.nicNumber}` : app.passportNumber ? `Passport: ${app.passportNumber}` : '—';
}

/**
 * Returns an operator label without ever exposing user email addresses.
 */
export function getSafeActorLabel(actor) {
  if (!actor) return 'System';
  const raw =
    typeof actor === 'string'
      ? actor
      : actor.displayName || actor.actorName || actor.roleLabel || actor.uid || 'Operator';
  const text = String(raw).trim();
  if (!text) return 'Operator';
  if (text.includes('@')) {
    return actor?.uid ? `User (${String(actor.uid).slice(0, 8)})` : 'SCBC Officer';
  }
  return text;
}
