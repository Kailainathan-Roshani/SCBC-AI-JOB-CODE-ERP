import test from 'node:test';
import assert from 'node:assert/strict';
import { IRD_STATUTORY_TEMPLATES } from '../config/itfpConfig.js';
import { calculateTax } from '../utils/taxCalculator.js';
import { escapeCsvCell } from '../utils/formatters.js';
import {
  emptyEmployer,
  makeFilingKey,
  sumEmployerIncome,
  validateEmploymentRecord,
  validateMoneyInput,
  validateNIC,
  validateStep,
  validateTIN,
  validateUploadFile,
} from '../utils/validation.js';

test('NIC validation accepts old (9 digits + V/X) and new (12 digits) formats and rejects invalid input', () => {
  assert.deepEqual(validateNIC('901234567v'), { valid: true, normalized: '901234567V', message: '' });
  assert.deepEqual(validateNIC('199012345678'), { valid: true, normalized: '199012345678', message: '' });
  assert.equal(validateNIC('12345').valid, false);
  assert.equal(validateNIC('901234567Z').valid, false);
});

test('TIN validation enforces configurable 9-digit Sri Lankan TIN rule', () => {
  assert.deepEqual(validateTIN('123456789'), { valid: true, normalized: '123456789', message: '' });
  assert.equal(validateTIN('12345678').valid, false);
  assert.equal(validateTIN('12345ABCD').valid, false);
  assert.equal(validateTIN('1234567890', '^\\d{10}$').valid, true);
});

test('Monetary validation rejects letters, negatives, and >2 decimal places', () => {
  assert.equal(validateMoneyInput('250000.50').valid, true);
  assert.equal(validateMoneyInput('-100').valid, false);
  assert.equal(validateMoneyInput('1200abc').valid, false);
  assert.equal(validateMoneyInput('100.123').valid, false);
});

test('Multiple employers sum gross income independently without overwriting', () => {
  const emp1 = { ...emptyEmployer(), employerName: 'Company A', basic: '1200000', bonus: '200000' };
  const emp2 = { ...emptyEmployer(), employerName: 'Company B', basic: '900000', transport: '120000' };
  const total = sumEmployerIncome(emp1) + sumEmployerIncome(emp2);
  assert.equal(sumEmployerIncome(emp1), 1400000);
  assert.equal(sumEmployerIncome(emp2), 1020000);
  assert.equal(total, 2420000);
});

test('Employment validation catches end date before start date and missing employer name', () => {
  const errs = validateEmploymentRecord({
    ...emptyEmployer(),
    employerName: '',
    startDate: '2025-10-01',
    endDate: '2025-05-01',
    employmentPeriod: 'Partial Year',
  });
  assert.ok(errs.employerName);
  assert.ok(errs.endDate);
});

test('Duplicate filing key deterministically combines TIN and Assessment Year', () => {
  assert.equal(makeFilingKey('123456789', '2024/2025'), '123456789__2024-2025');
  assert.equal(makeFilingKey('123456789', '2025/2026'), '123456789__2025-2026');
  assert.notEqual(
    makeFilingKey('123456789', '2024/2025'),
    makeFilingKey('123456789', '2025/2026')
  );
});

test('Unverified tax rules do not compute final tax payable and flag verification required', () => {
  const unverified = { ...IRD_STATUTORY_TEMPLATES['2025/2026'], verified: false };
  const res = calculateTax({ totalGross: 3600000, apit: 50000 }, unverified);
  assert.equal(res.verified, false);
  assert.equal(res.requiresVerification, true);
  assert.equal(res.taxPayable, 0);
  assert.equal(res.refund, 50000);
});

test('Verified AY 2024/2025 progressive slabs calculate tax accurately with integer cent precision', () => {
  const rules2425 = { ...IRD_STATUTORY_TEMPLATES['2024/2025'], verified: true };
  // Gross 3,000,000 - Personal Relief 1,200,000 = Taxable 1,800,000
  // Slabs: 500k*6% (30,000) + 500k*12% (60,000) + 500k*18% (90,000) + 300k*24% (72,000) = 252,000
  const res = calculateTax({ totalGross: 3000000, employeeEPF: 240000, employerETF: 90000, apit: 200000 }, rules2425);
  assert.equal(res.personalRelief, 1200000);
  assert.equal(res.deductions, 0); // EPF/ETF not deducted when allowEmployeeEPFDeduction=false
  assert.equal(res.taxableIncome, 1800000);
  assert.equal(res.taxPayable, 252000);
  assert.equal(res.finalBalance, 52000);
  assert.equal(res.refund, 0);
  assert.equal(res.position, 'PAYABLE');
});

test('Verified AY 2025/2026 revised slabs (LKR 1.8M relief, 1M @ 6%) compute refund when APIT exceeds tax', () => {
  const rules2526 = { ...IRD_STATUTORY_TEMPLATES['2025/2026'], verified: true };
  // Gross 2,800,000 - Personal Relief 1,800,000 = Taxable 1,000,000 -> 1,000,000 * 6% = 60,000
  // APIT 85,000 -> Balance 0, Refund 25,000
  const res = calculateTax({ totalGross: 2800000, apit: 85000 }, rules2526);
  assert.equal(res.personalRelief, 1800000);
  assert.equal(res.taxableIncome, 1000000);
  assert.equal(res.taxPayable, 60000);
  assert.equal(res.finalBalance, 0);
  assert.equal(res.refund, 25000);
  assert.equal(res.position, 'REFUND');
});

test('Zero balance produces NIL position with both payable and refund at zero', () => {
  const rules2526 = { ...IRD_STATUTORY_TEMPLATES['2025/2026'], verified: true };
  const res = calculateTax({ totalGross: 2800000, apit: 60000 }, rules2526);
  assert.equal(res.finalBalance, 0);
  assert.equal(res.refund, 0);
  assert.equal(res.position, 'NIL');
});

test('Missing T10 document blocks completion when t10Mandatory is true', () => {
  const errs = validateStep(5, { employers: [] }, [{ category: 'SalarySlip' }], { t10Mandatory: true });
  assert.ok(errs.documents);

  const okErrs = validateStep(5, { employers: [] }, [{ category: 'T10' }], { t10Mandatory: true });
  assert.equal(okErrs.documents, undefined);
});

test('File upload validation enforces MIME type and configurable max size', () => {
  assert.equal(validateUploadFile({ type: 'application/pdf', size: 1024 * 1024 }).valid, true);
  assert.equal(validateUploadFile({ type: 'application/zip', size: 1024 }).valid, false);
  assert.equal(validateUploadFile({ type: 'image/png', size: 6 * 1024 * 1024 }).valid, false);
});

test('CSV export helper neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('Normal, Name'), '"Normal, Name"');
});
