// Configurable ITFP module settings and verified IRD statutory reference templates.
// Templates start with verified: false until an Admin reviews and saves them in Settings.

export const ITFP_DEFAULT_CONFIG = {
  tinPattern: '^\\d{9}$',
  tinDescription: '9-digit Sri Lankan TIN',
  maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB (matches storage.rules okFile())
  t10Mandatory: true,
  defaultAssessmentYear: '2025/2026',
};

export const IRD_STATUTORY_TEMPLATES = {
  '2024/2025': {
    assessmentYear: '2024/2025',
    effectiveFrom: '2024-04-01',
    effectiveTo: '2025-03-31',
    personalRelief: 1200000,
    allowEmployeeEPFDeduction: false,
    maxOtherDeductions: null,
    slabs: [
      { from: 0, to: 500000, rate: 0.06, label: 'First LKR 500,000' },
      { from: 500000, to: 1000000, rate: 0.12, label: 'Next LKR 500,000' },
      { from: 1000000, to: 1500000, rate: 0.18, label: 'Next LKR 500,000' },
      { from: 1500000, to: 2000000, rate: 0.24, label: 'Next LKR 500,000' },
      { from: 2000000, to: 2500000, rate: 0.30, label: 'Next LKR 500,000' },
      { from: 2500000, to: null, rate: 0.36, label: 'Balance above LKR 2,500,000' },
    ],
    conditions: 'Resident individual / non-resident Sri Lankan citizen. Employee EPF/ETF contributions are not automatically deductible against employment income under IRD Act No. 24 of 2017 unless specific qualifying relief applies.',
    sourceUrl: 'https://www.ird.gov.lk/',
    verifiedDate: '2025-04-01',
    verified: false,
  },
  '2025/2026': {
    assessmentYear: '2025/2026',
    effectiveFrom: '2025-04-01',
    effectiveTo: '2026-03-31',
    personalRelief: 1800000,
    allowEmployeeEPFDeduction: false,
    maxOtherDeductions: null,
    slabs: [
      { from: 0, to: 1000000, rate: 0.06, label: 'First LKR 1,000,000' },
      { from: 1000000, to: 1500000, rate: 0.18, label: 'Next LKR 500,000' },
      { from: 1500000, to: 2000000, rate: 0.24, label: 'Next LKR 500,000' },
      { from: 2000000, to: 2500000, rate: 0.30, label: 'Next LKR 500,000' },
      { from: 2500000, to: null, rate: 0.36, label: 'Balance above LKR 2,500,000' },
    ],
    conditions: 'Inland Revenue (Amendment) Act No. 02 of 2025 (effective 1 April 2025): Personal relief LKR 1,800,000 p.a.; first taxable slab widened to LKR 1,000,000 at 6%, followed by LKR 500,000 slabs at 18%, 24%, 30%, and 36% on balance.',
    sourceUrl: 'https://www.ird.gov.lk/',
    verifiedDate: '2025-04-01',
    verified: false,
  },
  '2026/2027': {
    assessmentYear: '2026/2027',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    personalRelief: 1800000,
    allowEmployeeEPFDeduction: false,
    maxOtherDeductions: null,
    slabs: [
      { from: 0, to: 1000000, rate: 0.06, label: 'First LKR 1,000,000' },
      { from: 1000000, to: 1500000, rate: 0.18, label: 'Next LKR 500,000' },
      { from: 1500000, to: 2000000, rate: 0.24, label: 'Next LKR 500,000' },
      { from: 2000000, to: 2500000, rate: 0.30, label: 'Next LKR 500,000' },
      { from: 2500000, to: null, rate: 0.36, label: 'Balance above LKR 2,500,000' },
    ],
    conditions: 'Requires Admin verification against latest IRD notices for Y/A 2026/2027 before marking verified=true.',
    sourceUrl: 'https://www.ird.gov.lk/',
    verifiedDate: '',
    verified: false,
  },
};
