import test from 'node:test';
import assert from 'node:assert/strict';
import { toCents, isMoney, c } from '../src/lib/money.js';
import { validNic, validTin, validPhone, normalizeNic, validateFiling, completionBlockers } from '../src/lib/validators.js';
import { computeTax, slabTax } from '../src/lib/tax.js';
import { canTransition, filingKey, isLocked } from '../src/lib/workflow.js';
import { SEED_RULES } from '../src/lib/taxRules.js';

const rule = { ...SEED_RULES['2025-2026'], verified: true };
const emp = (income, extra = {}) => ({ name: 'ACME', period: 'Full Year', income, ...extra });

test('money: integer cents, rejects bad input', () => {
  assert.equal(toCents('0.1') + toCents('0.2'), 30);
  assert.equal(toCents('1,250.55'), 125055);
  for (const bad of ['-5', 'abc', '1.234', '1e3', '$5']) assert.ok(!isMoney(bad), bad);
  assert.ok(isMoney('') && isMoney('0'));
});
test('NIC validation + normalization', () => {
  assert.ok(validNic('851234567v')); assert.equal(normalizeNic(' 851234567v '), '851234567V');
  assert.ok(validNic('198512345678')); assert.ok(!validNic('85123456')); assert.ok(!validNic('1985123456789'));
});
test('TIN validation is configurable', () => {
  assert.ok(validTin('123456789')); assert.ok(!validTin('12345678')); assert.ok(!validTin('12345678A'));
  assert.ok(validTin('12345678901', '^\\d{11}$'));
});
test('phone validation rejects malformed values', () => {
  assert.ok(validPhone('')); assert.ok(validPhone('+94 77 123 4567'));
  assert.ok(!validPhone('abc123')); assert.ok(!validPhone('12'));
});
test('gross = sum of components; multiple employers', () => {
  const f = { employers: [emp({ basic: '1000000', bonus: '50000.50' }), emp({ basic: '200000', transport: '10000' })] };
  assert.equal(computeTax(f, rule).grossEmployment, 126000050);
});
test('tax: below relief is zero; slab maths for 2025/26', () => {
  assert.equal(computeTax({ employers: [emp({ basic: '1800000' })] }, rule).taxPayable, 0);
  // taxable 2,000,000 -> 1,000,000@6% + 500,000@18% + 500,000@24% = 60,000+90,000+120,000 = 270,000
  const r = computeTax({ employers: [emp({ basic: '3800000' })] }, rule);
  assert.equal(r.taxable, 200000000); assert.equal(r.taxPayable, 27000000);
  // 3,000,000 -> 60k + 90k + 120k + 150k + 500,000@36% (180k) = 600,000
  assert.equal(slabTax(300000000, rule.slabs).totalCents, 60000000);
});
test('APIT and refund / balance', () => {
  const refund = computeTax({ employers: [emp({ basic: '3800000' }, { apit: '300000' })] }, rule);
  assert.equal(refund.position, 'REFUND'); assert.equal(refund.refund, 3000000); assert.equal(refund.balanceDue, 0);
  const due = computeTax({ employers: [emp({ basic: '3800000' }, { apit: '100000' })] }, rule);
  assert.equal(due.position, 'PAYABLE'); assert.equal(due.balanceDue, 17000000); assert.equal(due.refund, 0);
  assert.equal(computeTax({ employers: [emp({ basic: '1000000' })] }, rule).position, 'NO_BALANCE');
});
test('year-specific rules are not mixed', () => {
  const f = { employers: [emp({ basic: '3800000' })] };
  assert.notEqual(computeTax(f, rule).taxPayable, computeTax(f, { ...SEED_RULES['2024-2025'], verified: true }).taxPayable);
});
test('unverified or missing rules cannot complete', () => {
  assert.ok(computeTax({ employers: [] }, null).missingRule);
  const f = { fullName: 'A', nic: '851234567V', tin: '123456789', assessmentYear: '2025/2026', employers: [emp({ basic: '1' })] };
  assert.ok(completionBlockers(f, SEED_RULES['2025-2026'], {}, { 'T10 Certificate': 1 }).some((m) => /not verified/.test(m)));
});
test('missing T10 blocks completion; configurable', () => {
  const f = { fullName: 'A', nic: '851234567V', tin: '123456789', assessmentYear: '2025/2026', employers: [emp({ basic: '1' })] };
  assert.ok(completionBlockers(f, rule, {}, {}).some((m) => /T10/.test(m)));
  assert.equal(completionBlockers(f, rule, { t10Required: false }, {}).length, 0);
});
test('validation: dates, negatives, letters', () => {
  const f = { fullName: 'A', nic: '851234567V', tin: '123456789', assessmentYear: '2025/2026',
    employers: [emp({ basic: '-1', bonus: 'abc' }, { period: 'Partial Year', start: '2025-09-01', end: '2025-05-01', apit: '-3' })] };
  const m = validateFiling(f).map((x) => x.msg).join('|');
  assert.match(m, /start date cannot be after/); assert.match(m, /Basic/); assert.match(m, /Bonus/); assert.match(m, /apit/);
});
test('deductions need configured category and respect caps', () => {
  const r2 = { ...rule, deductionCategories: [{ key: 'x', label: 'X', maxCents: 100000 }] };
  const f = { employers: [emp({ basic: '3800000' })], deductions: [{ categoryKey: 'x', amount: '5000' }] };
  assert.equal(computeTax(f, r2).qualifying, 100000);
  assert.equal(computeTax({ ...f, deductions: [{ categoryKey: 'nope', amount: '5000' }] }, r2).qualifying, 0);
});
test('workflow: Completed and Filed are separate; deterministic key; locking', () => {
  assert.ok(canTransition('In Progress', 'Completed')); assert.ok(!canTransition('In Progress', 'Filed'));
  assert.ok(canTransition('Completed', 'Filed')); assert.ok(!canTransition('Filed', 'Draft'));
  assert.equal(filingKey(' 123456789 ', '2025/2026'), '123456789_2025-2026');
  assert.ok(isLocked('Completed') && isLocked('Filed') && !isLocked('Draft'));
});
