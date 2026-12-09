export function formatLKR(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `LKR ${safe.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyPlain(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return (Math.round(safe * 100) / 100).toFixed(2);
}

export function formatDateTime(ts) {
  if (!ts) return '—';
  let date = null;
  if (typeof ts?.toDate === 'function') date = ts.toDate();
  else if (typeof ts?.seconds === 'number') date = new Date(ts.seconds * 1000);
  else if (ts instanceof Date) date = ts;
  else if (typeof ts === 'string' || typeof ts === 'number') date = new Date(ts);

  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(ts) {
  if (!ts) return '—';
  let date = null;
  if (typeof ts?.toDate === 'function') date = ts.toDate();
  else if (typeof ts?.seconds === 'number') date = new Date(ts.seconds * 1000);
  else if (ts instanceof Date) date = ts;
  else if (typeof ts === 'string' || typeof ts === 'number') date = new Date(ts);

  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection (=, +, -, @)
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
