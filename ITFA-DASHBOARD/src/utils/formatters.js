export function toNumber(val) {
  if (val === null || val === undefined || val === '') return 0;
  const n = Number(String(val).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function formatLKR(amount, showSign = false) {
  const n = toNumber(amount);
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(n));
  if (showSign && n > 0) return `+LKR ${formatted}`;
  if (n < 0) return `-LKR ${formatted}`;
  return `LKR ${formatted}`;
}

export function formatNumber(amount) {
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(toNumber(amount));
}

export function normalizeNIC(nic) {
  return String(nic || '').trim().toUpperCase();
}

export function normalizeTIN(tin) {
  return String(tin || '').trim().toUpperCase();
}

export function formatDateTime(ts) {
  if (!ts) return '—';
  let date;
  if (typeof ts?.toDate === 'function') {
    date = ts.toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'object' && typeof ts.seconds === 'number') {
    date = new Date(ts.seconds * 1000);
  } else {
    date = new Date(ts);
  }
  if (Number.isNaN(date.getTime())) return String(ts);
  return date.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(ts) {
  if (!ts) return '—';
  let date;
  if (typeof ts?.toDate === 'function') {
    date = ts.toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'object' && typeof ts.seconds === 'number') {
    date = new Date(ts.seconds * 1000);
  } else {
    date = new Date(ts);
  }
  if (Number.isNaN(date.getTime())) return String(ts);
  return date.toISOString().slice(0, 10);
}

export function deriveIncomeType(income = {}) {
  const salary = toNumber(income.annualSalary);
  const business = toNumber(income.businessIncome);
  const rent = toNumber(income.rentalIncome);
  const otherSources =
    toNumber(income.bankInterest) +
    toNumber(income.dividendIncome) +
    toNumber(income.foreignIncome) +
    toNumber(income.otherIncome);

  const activeCategories = [
    salary > 0 ? 'salary' : null,
    business > 0 ? 'business' : null,
    rent > 0 ? 'rent' : null,
    otherSources > 0 ? 'other' : null,
  ].filter(Boolean);

  if (activeCategories.length === 0) return 'Salary Only';
  if (activeCategories.length === 1) {
    if (activeCategories[0] === 'salary') return 'Salary Only';
    if (activeCategories[0] === 'business') return 'Business';
    if (activeCategories[0] === 'rent') return 'Rent';
  }
  return 'Mixed';
}

export function deriveTaxCategory(calc = {}) {
  const balance = toNumber(calc.balanceTaxPayable);
  const refund = toNumber(calc.refundAmount);
  if (balance > 0) return 'Tax Payable';
  if (refund > 0) return 'Refund';
  return 'Zero Tax';
}

export function generateClientCode(existingClients = []) {
  let maxNum = 0;
  for (const c of existingClients) {
    const match = String(c.clientCode || c.id || '').match(/ITFA-TP-(\d+)/);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
  }
  const next = String(maxNum + 1).padStart(4, '0');
  return `ITFA-TP-${next}`;
}

export function safeYearSlug(year) {
  return String(year || '').replace(/[^0-9A-Za-z_-]/g, '-');
}
