import { c, sum } from './money.js';
import { INCOME_FIELDS } from './workflow.js';

export const grossOf = (e) => sum(INCOME_FIELDS.map(([k]) => c(e?.income?.[k])));

export function slabTax(taxableCents, slabs) {
  let left = taxableCents, total = 0; const rows = [];
  for (const s of slabs) {
    if (left <= 0) break;
    const part = s.widthCents == null ? left : Math.min(left, s.widthCents);
    const tax = Math.round((part * s.rateBps) / 10000);
    rows.push({ amountCents: part, rateBps: s.rateBps, taxCents: tax });
    total += tax; left -= part;
  }
  return { totalCents: total, rows };
}

// Pure, rule-driven calculation. `rule` is the assessment-year tax rule record.
export function computeTax(f, rule) {
  const warnings = [];
  if (!rule) return { missingRule: true, warnings: ['No tax rule configured for this assessment year.'] };
  const employers = f.employers || [];
  const grossEmployment = sum(employers.map(grossOf));
  const otherAssessable = c(f.otherAssessable);
  const statutory = grossEmployment + otherAssessable;

  let allowedDeductions = 0;
  for (const d of f.deductions || []) {
    const amt = c(d.amount); if (!amt) continue;
    const cat = (rule.deductionCategories || []).find((x) => x.key === d.categoryKey);
    if (!cat) { warnings.push('A deduction uses a category that is not configured for this year; it was not applied.'); continue; }
    if (cat.maxCents != null && amt > cat.maxCents) warnings.push(`Deduction "${cat.label}" exceeds the permitted limit; capped.`);
    allowedDeductions += cat.maxCents != null ? Math.min(amt, cat.maxCents) : amt;
  }
  const qualifying = Math.min(allowedDeductions, statutory);
  const relief = rule.personalReliefCents || 0;
  const taxable = Math.max(0, statutory - qualifying - relief);
  const { totalCents: taxPayable, rows } = slabTax(taxable, rule.slabs || []);
  const apit = sum(employers.map((e) => c(e.apit)));
  const credits = c(f.otherCredits);
  const balance = taxPayable - apit - credits;
  const position = balance > 0 ? 'PAYABLE' : balance < 0 ? 'REFUND' : 'NO_BALANCE';
  if (!rule.verified) warnings.push('Tax rules for this year are NOT verified - result is a draft estimate, not final.');
  return {
    grossEmployment, otherAssessable, statutory, qualifying, relief, taxable, taxPayable, slabRows: rows,
    apit, credits, balance, balanceDue: Math.max(balance, 0), refund: Math.max(-balance, 0), position,
    verified: !!rule.verified, warnings,
  };
}
