import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSSCL } from '../src/utils/ssclCalculator.js';
import { DEFAULT_TAX_RULES, DEFAULT_APP_SETTINGS } from '../src/utils/ssclRules.js';
import {
  CALENDAR_YEAR_QUARTER_MAPPING,
  DEFAULT_QUARTER_MAPPING,
  getQuarterDateRange,
  validateQuarterDates,
} from '../src/utils/dateUtils.js';
import {
  buildFilingDuplicateKey,
  validateCompanyForm,
  validateFilingForm,
} from '../src/utils/validators.js';

test('SSCL Calculation: Importation (100% liable @ 2.5%)', () => {
  const res = calculateSSCL({
    totalTurnover: 20000000,
    exemptTurnover: 0,
    taxableCategory: 'IMPORTATION',
    quarterEndDate: '2026-06-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(res.isValid, true);
  assert.equal(res.applicableLiablePercentage, 100);
  assert.equal(res.liableTurnover, 20000000);
  assert.equal(res.grossSsclPayable, 500000);
});

test('SSCL Calculation: Manufacturing (85% liable @ 2.5%)', () => {
  const res = calculateSSCL({
    totalTurnover: 10000000,
    exemptTurnover: 0,
    taxableCategory: 'MANUFACTURING',
    quarterEndDate: '2026-06-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(res.applicableLiablePercentage, 85);
  assert.equal(res.liableTurnover, 8500000);
  assert.equal(res.grossSsclPayable, 212500);
});

test('SSCL Calculation: Registered Distributor of Local Mfg (25% liable @ 2.5%)', () => {
  const res = calculateSSCL({
    totalTurnover: 40000000,
    exemptTurnover: 0,
    taxableCategory: 'DISTRIBUTOR_LOCAL_MFG',
    quarterEndDate: '2026-06-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(res.applicableLiablePercentage, 25);
  assert.equal(res.liableTurnover, 10000000);
  assert.equal(res.grossSsclPayable, 250000);
});

test('SSCL Calculation: Wholesale & Retail (50% liable @ 2.5%)', () => {
  const res = calculateSSCL({
    totalTurnover: 30000000,
    exemptTurnover: 2000000,
    taxableCategory: 'WHOLESALE_RETAIL',
    alreadyPaid: 100000,
    penaltyInterest: 5000,
    quarterEndDate: '2026-06-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(res.liableTurnover, 14000000);
  assert.equal(res.grossSsclPayable, 350000);
  assert.equal(res.balanceSsclToPay, 250000);
  assert.equal(res.totalAmountDue, 255000);
});

test('Effective-dated thresholds: 15M before Jul 2026 vs 9M from Jul 2026', () => {
  const q2Pre = calculateSSCL({
    totalTurnover: 10000000,
    taxableCategory: 'OTHER_SERVICES',
    isSsclRegistered: 'Yes',
    quarterEndDate: '2026-06-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(q2Pre.thresholdAssessment.quarterlyThreshold, 15000000);
  assert.equal(q2Pre.thresholdAssessment.belowQuarterlyThreshold, true);
  // Registered entity below threshold must still calculate tax and warn (not auto-exempt)
  assert.equal(q2Pre.grossSsclPayable, 250000);
  assert.ok(q2Pre.warnings.some((w) => w.includes('NOT automatically exempt')));

  const q3Post = calculateSSCL({
    totalTurnover: 10000000,
    taxableCategory: 'OTHER_SERVICES',
    isSsclRegistered: 'Yes',
    quarterEndDate: '2026-09-30',
    taxRules: DEFAULT_TAX_RULES,
  });
  assert.equal(q3Post.thresholdAssessment.quarterlyThreshold, 9000000);
  assert.equal(q3Post.thresholdAssessment.belowQuarterlyThreshold, false);
});

test('Quarter Date Mapping supports Tax Year (Apr-Mar) and Calendar Year (Jan-Dec)', () => {
  const taxQ1 = getQuarterDateRange('2026/2027', 'Q1', DEFAULT_QUARTER_MAPPING);
  assert.deepEqual(taxQ1, { startDate: '2026-04-01', endDate: '2026-06-30' });

  const taxQ4 = getQuarterDateRange('2026/2027', 'Q4', DEFAULT_QUARTER_MAPPING);
  assert.deepEqual(taxQ4, { startDate: '2027-01-01', endDate: '2027-03-31' });

  const calQ1 = getQuarterDateRange('2026/2027', 'Q1', CALENDAR_YEAR_QUARTER_MAPPING);
  assert.deepEqual(calQ1, { startDate: '2026-01-01', endDate: '2026-03-31' });

  const invalidDate = validateQuarterDates(
    '2026/2027',
    'Q1',
    '2026-01-01',
    '2026-03-31',
    DEFAULT_QUARTER_MAPPING
  );
  assert.ok(invalidDate);
});

test('Company and Filing Validations enforce staff, TIN, phone, exempt <= total, and duplicate keys', () => {
  const cmpErrs = validateCompanyForm(
    {
      companyName: 'Test Co',
      tinNumber: '1234',
      brNumber: 'PV123',
      companyType: 'Private Limited',
      businessAddress: 'Colombo',
      phoneNumber: '077123',
      emailId: 'bad-email',
      contactPersonName: 'Officer',
      ssclRegistered: 'Yes',
      ssclRegistrationNumber: '',
      vatRegistered: 'Yes',
      vatNumber: '',
    },
    DEFAULT_APP_SETTINGS
  );
  assert.ok(cmpErrs.tinNumber);
  assert.ok(cmpErrs.phoneNumber);
  assert.ok(cmpErrs.emailId);
  assert.ok(cmpErrs.ssclRegistrationNumber);
  assert.ok(cmpErrs.vatNumber);

  const filingErrsNoStaff = validateFilingForm(
    {
      companyName: 'Test Co',
      tinNumber: '123456789',
      assessmentYear: '2026/2027',
      quarter: 'Q1',
      quarterStartDate: '2026-04-01',
      quarterEndDate: '2026-06-30',
      totalTurnover: '1000',
      exemptTurnover: '2000',
    },
    { mode: 'draft', selectedStaff: null, appSettings: DEFAULT_APP_SETTINGS, documents: [] }
  );
  assert.equal(filingErrsNoStaff._staff, 'Please select your staff identity before continuing.');
  assert.ok(filingErrsNoStaff.exemptTurnover);

  assert.equal(buildFilingDuplicateKey('123456789', '2026/2027', 'q1'), '123456789_2026-2027_Q1');
});
