// Currency is handled as integer cents to avoid floating-point errors.
export function toCents(v) {
  if (v === '' || v == null) return 0;
  const s = String(v).replace(/,/g, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  const [i, d = ''] = s.split('.');
  return Number(i) * 100 + Number((d + '00').slice(0, 2));
}
export const isMoney = (v) => Number.isFinite(toCents(v));
export const c = (v) => { const x = toCents(v); return Number.isFinite(x) ? x : 0; };
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const fmt = (cents) =>
  'LKR ' + (cents / 100).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const centsToStr = (cents) => (cents / 100).toFixed(2);
