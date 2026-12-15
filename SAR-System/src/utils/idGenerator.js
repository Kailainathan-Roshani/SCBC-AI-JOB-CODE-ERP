function randomDigits(length = 6) {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return String(Math.floor(min + Math.random() * (max - min + 1)));
}

export function generateClientId() {
  const year = new Date().getFullYear();
  return `CLI-${year}-${randomDigits(6)}`;
}

export function generateRequestId() {
  const year = new Date().getFullYear();
  return `SAR-${year}-${randomDigits(6)}`;
}

export function generateRowId(prefix = 'ROW') {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomDigits(4)}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrencyLkr(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `LKR ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
