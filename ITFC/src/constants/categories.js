export const TAXPAYER_CATEGORIES = Object.freeze({
  GOVERNMENT_STAFF: 'Government Staff',
  PENSIONER: 'Pensioner',
  SENIOR_CITIZEN: 'Senior Citizen',
  NIL_TAX_PAYER: 'Nil Tax Payer',
});

export const CATEGORY_LIST = Object.freeze([
  TAXPAYER_CATEGORIES.GOVERNMENT_STAFF,
  TAXPAYER_CATEGORIES.PENSIONER,
  TAXPAYER_CATEGORIES.SENIOR_CITIZEN,
  TAXPAYER_CATEGORIES.NIL_TAX_PAYER,
]);

export const CATEGORY_CONFIG = Object.freeze({
  [TAXPAYER_CATEGORIES.GOVERNMENT_STAFF]: {
    label: 'Government Staff',
    shortLabel: 'Govt. Staff',
    color: '#22D3EE',
    description: 'Public sector employee with salary and APIT/PAYE records.',
    recommendedDocuments: ['nicCopy', 't10OrSalaryCertificate', 'whtAitCertificates'],
    fields: [
      {
        name: 'employmentIncome',
        label: 'Employment Income (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 125000',
        helpText: 'Primary monthly or periodic employment income amount.',
      },
      {
        name: 'annualSalary',
        label: 'Annual Salary (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 1500000',
        helpText: 'Total gross annual salary for the assessment year.',
      },
      {
        name: 'apitPayeDetails',
        label: 'APIT / PAYE Details',
        type: 'textarea',
        required: true,
        placeholder: 'e.g. T-10 Certificate issued; APIT deducted LKR 0 / employer details',
        helpText: 'Record APIT/PAYE deduction status, employer reference, or T-10 summary.',
      },
    ],
  },
  [TAXPAYER_CATEGORIES.PENSIONER]: {
    label: 'Pensioner',
    shortLabel: 'Pensioner',
    color: '#EAB308',
    description: 'Retired taxpayer declaring monthly and annual pension income.',
    recommendedDocuments: ['nicCopy', 'pensionSlipOrStatement', 'bankInterestCertificates'],
    fields: [
      {
        name: 'monthlyPensionAmount',
        label: 'Monthly Pension Amount (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 65000',
        helpText: 'Gross monthly pension entitlement.',
      },
      {
        name: 'annualPensionAmount',
        label: 'Annual Pension Amount (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 780000',
        helpText: 'Total pension received during the assessment year.',
      },
    ],
  },
  [TAXPAYER_CATEGORIES.SENIOR_CITIZEN]: {
    label: 'Senior Citizen',
    shortLabel: 'Senior Citizen',
    color: '#10B981',
    description: 'Senior citizen declaring fixed deposit and savings bank interest.',
    recommendedDocuments: [
      'nicCopy',
      'bankInterestCertificates',
      'whtAitCertificates',
    ],
    fields: [
      {
        name: 'fixedDepositInterest',
        label: 'Fixed Deposit Interest (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 420000',
        helpText: 'Annual interest earned from fixed deposits.',
      },
      {
        name: 'savingsBankInterest',
        label: 'Savings Bank Interest (LKR)',
        type: 'number',
        required: true,
        placeholder: 'e.g. 45000',
        helpText: 'Annual interest earned from savings bank accounts.',
      },
    ],
  },
  [TAXPAYER_CATEGORIES.NIL_TAX_PAYER]: {
    label: 'Nil Tax Payer',
    shortLabel: 'Nil Tax Payer',
    color: '#94A3B8',
    description: 'Zero-income or below-threshold taxpayer declaration.',
    recommendedDocuments: ['nicCopy', 'otherSupportingDocuments'],
    fields: [
      {
        name: 'zeroIncomeDeclaration',
        label: 'Zero-Income Declaration',
        type: 'checkbox',
        required: true,
        helpText: 'Confirm taxpayer declares zero or below-threshold taxable income.',
      },
      {
        name: 'belowThresholdIncomeDetails',
        label: 'Below-Threshold Income Details',
        type: 'textarea',
        required: true,
        placeholder: 'Explain income status (e.g. dependent, no taxable income, or below threshold amount and source).',
        helpText: 'Provide clear declaration details supporting Nil Tax Payer status.',
      },
    ],
  },
});

export function createEmptyIncomeDetails() {
  return {
    employmentIncome: '',
    annualSalary: '',
    apitPayeDetails: '',
    monthlyPensionAmount: '',
    annualPensionAmount: '',
    fixedDepositInterest: '',
    savingsBankInterest: '',
    zeroIncomeDeclaration: false,
    belowThresholdIncomeDetails: '',
  };
}
