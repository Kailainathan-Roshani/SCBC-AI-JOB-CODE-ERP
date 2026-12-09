const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-07" -> "07 Dec 2026" ; empty -> "—" */
export function fmtDate(s) {
  if (!s) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : s;
}

/** Date object -> "07 Dec 2026, 10:29" */
export function fmtDateTime(d) {
  if (!d) return '—';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const fmtSize = (bytes) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

export const fmtMoney = (v) =>
  v === null || v === undefined || v === '' ? '—' : `LKR ${Number(v).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

export const show = (v) => (v === null || v === undefined || String(v).trim() === '' ? '—' : v);
