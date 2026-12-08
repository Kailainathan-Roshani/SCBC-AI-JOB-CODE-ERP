export const PROJECT_NAME = 'ITFA Staff Dashboard';
export const PROJECT_FULL_NAME = 'Individual Income Tax Filing Annual';
export const DIVISION_NAME = 'INCOME TAX DIVISION';

export const FILING_STATUSES = [
  'Draft',
  'Pending Documents',
  'Filed',
  'Paid',
];

export const INCOME_TYPES = [
  'Salary Only',
  'Business',
  'Rent',
  'Mixed',
];

export const TAX_CATEGORIES = [
  'Tax Payable',
  'Refund',
  'Zero Tax',
];

export const DOCUMENT_TYPES = [
  'NIC Copy',
  'T10',
  'Bank Interest Certificate',
  'Rent Agreement',
  'Donation Receipt',
  'Insurance Receipt',
  'Payment Receipt',
  'Other Supporting Documents',
];

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed'];

export const DEFAULT_ASSESSMENT_YEARS = [
  '2023/2024',
  '2024/2025',
  '2025/2026',
];

export const PERSONAL_RELIEF_REFERENCE_LKR = 1800000;

export const RULE_VERIFICATION_STATUSES = [
  'incomplete',
  'configured',
  'verified',
];

export const DEFAULT_SETTINGS = {
  id: 'app_settings',
  assessmentYears: ['2023/2024', '2024/2025', '2025/2026'],
  defaultAssessmentYear: '2025/2026',
  currency: 'LKR',
  roundingMode: 'nearest', // 'nearest' | 'floor' | 'none'
  tinPattern: '^\\d{10}$',
  tinRuleDescription: 'Must be exactly 10 digits',
  vtinPattern: '^[A-Za-z0-9-]{6,15}$',
  vtinRuleDescription: 'Optional; 6 to 15 alphanumeric characters if provided',
  maxUploadSizeMB: 10,
  allowedFileExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
  requireVerifiedRulesForSubmission: true,
  allowDuplicateClientYearDraft: false,
  applicationTitle: 'ITFA – Individual Income Tax Filing Annual',
  divisionLabel: 'INCOME TAX DIVISION',
};

export const createEmptyTaxRuleForYear = (assessmentYear) => ({
  assessmentYear,
  verificationStatus: 'incomplete', // 'incomplete' | 'configured' | 'verified'
  verifiedBy: '',
  verifiedReference: '',
  notes: 'Tax brackets and reliefs have not yet been entered and verified for this assessment year.',
  reliefs: {
    personalRelief: {
      label: 'Personal Relief',
      enabled: false,
      defaultAmount: PERSONAL_RELIEF_REFERENCE_LKR,
      maxCap: PERSONAL_RELIEF_REFERENCE_LKR,
      autoApplyDefault: false,
    },
    lifeInsurance: {
      label: 'Life Insurance Premium',
      enabled: false,
      maxCap: 0,
    },
    donations: {
      label: 'Donations',
      enabled: false,
      maxCap: 0,
    },
    solarRelief: {
      label: 'Solar Relief',
      enabled: false,
      maxCap: 0,
    },
    qualifyingPayments: {
      label: 'Qualifying Payments',
      enabled: false,
      maxCap: 0,
    },
    otherReliefs: {
      label: 'Other Applicable Reliefs',
      enabled: false,
      maxCap: 0,
    },
  },
  brackets: [],
  documentChecklist: {
    nicCopyRequired: true,
    t10RequiredWhenSalaryPositive: true,
    bankCertRequiredWhenInterestPositive: false,
    rentAgreementRequiredWhenRentPositive: false,
    donationReceiptRequiredWhenDonationPositive: false,
    insuranceReceiptRequiredWhenInsurancePositive: false,
  },
});
