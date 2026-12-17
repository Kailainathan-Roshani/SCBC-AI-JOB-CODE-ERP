import { isMoney, c } from './money.js';
import { INCOME_FIELDS } from './workflow.js';

export const normalizeNic = (v) => String(v || '').replace(/\s+/g, '').toUpperCase();
export const validNic = (v) => /^(\d{9}[VX]|\d{12})$/.test(normalizeNic(v));
// TIN format is configurable (settings.tinPattern); default = 9 digits.
export const validTin = (v, pattern = '^\\d{9}$') => new RegExp(pattern).test(String(v || '').trim());
export const validEmail = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const validPhone = (v) => !v || /^[0-9+\-()\s]{7,20}$/.test(String(v).trim());
export const sanitize = (s) => String(s ?? '').replace(/[<>]/g, '').trim();

// Data-quality errors (block nothing but must be fixed before completion).
export function validateFiling(f, settings = {}) {
  const e = [];
  if (!sanitize(f.fullName)) e.push({ step: 1, msg: 'Full name is required.' });
  if (!validNic(f.nic)) e.push({ step: 1, msg: 'NIC must be 9 digits + V/X, or 12 digits.' });
  if (!validTin(f.tin, settings.tinPattern)) e.push({ step: 1, msg: 'TIN format is invalid.' });
  if (!validEmail(f.email)) e.push({ step: 1, msg: 'Email address is invalid.' });
  if (!validPhone(f.phone)) e.push({ step: 1, msg: 'Phone number is invalid.' });
  if (!f.assessmentYear) e.push({ step: 1, msg: 'Assessment year is required.' });
  const emps = f.employers || [];
  if (!emps.length || !emps.some((x) => sanitize(x.name))) e.push({ step: 2, msg: 'At least one employer name is required.' });
  emps.forEach((x, i) => {
    const n = `Employer ${i + 1}`;
    if (!sanitize(x.name)) e.push({ step: 2, msg: `${n}: employer name is required.` });
    if (x.period === 'Partial Year') {
      if (!x.start || !x.end) e.push({ step: 2, msg: `${n}: partial year needs start and end dates.` });
      else if (x.start > x.end) e.push({ step: 2, msg: `${n}: start date cannot be after end date.` });
    }
    for (const [k, l] of INCOME_FIELDS) if (!isMoney(x.income?.[k])) e.push({ step: 3, msg: `${n}: ${l} is not a valid amount.` });
    for (const k of ['epfEmployee', 'etfEmployer', 'otherDeductions', 'apit']) if (!isMoney(x[k])) e.push({ step: k === 'apit' ? 4 : 3, msg: `${n}: ${k} is not a valid amount.` });
  });
  if (!isMoney(f.otherAssessable)) e.push({ step: 3, msg: 'Other assessable income is not a valid amount.' });
  if (!isMoney(f.otherCredits)) e.push({ step: 4, msg: 'Other credits is not a valid amount.' });
  (f.deductions || []).forEach((d) => { if (!isMoney(d.amount)) e.push({ step: 4, msg: 'A deduction amount is invalid.' }); });
  return e;
}

// Extra conditions that must hold before a filing can be marked Completed.
export function completionBlockers(f, rule, settings = {}, docCounts = {}) {
  const b = validateFiling(f, settings).map((x) => x.msg);
  if (!rule) b.push('No tax rule exists for this assessment year.');
  else if (!rule.verified) b.push('Tax rules for this assessment year are not verified.');
  if (settings.t10Required !== false && !(docCounts['T10 Certificate'] > 0)) b.push('T10 certificate is missing.');
  if (rule) for (const d of f.deductions || []) {
    const cat = (rule.deductionCategories || []).find((x) => x.key === d.categoryKey);
    if (c(d.amount) && !cat) b.push('A deduction category is not configured for this year.');
    else if (cat && cat.maxCents != null && c(d.amount) > cat.maxCents) b.push(`Deduction "${cat.label}" exceeds its permitted limit.`);
  }
  return b;
}
