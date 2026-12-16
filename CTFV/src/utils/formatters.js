export function formatLKR(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatNumber(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDate(value) {
  if (!value) return '—';
  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString().slice(0, 10);
  }
  if (value?.seconds) {
    return new Date(value.seconds * 1000).toISOString().slice(0, 10);
  }
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toISOString().slice(0, 10);
}

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function currentMonthISO() {
  return new Date().toISOString().slice(0, 7);
}

export function generateCode(prefix, existingCount = 0) {
  const yr = new Date().getFullYear().toString().slice(-2);
  const seq = String(existingCount + 1).padStart(4, '0');
  return `${prefix}-${yr}-${seq}`;
}

export function getStatusBadgeClass(status) {
  const s = String(status || '').toLowerCase();
  if (['active', 'paid', 'submitted', 'approved', 'completed'].includes(s)) return 'ok';
  if (['pending', 'draft', 'prepared', 'partial', 'prospect'].includes(s)) return 'warn';
  if (['assessed', 'filed', 'standard'].includes(s)) return 'cyan';
  if (['overdue', 'suspended', 'deregistered', 'inactive', 'rejected'].includes(s)) return 'bad';
  if (['zero-rated', 'exempt'].includes(s)) return 'gold';
  return 'muted';
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}
