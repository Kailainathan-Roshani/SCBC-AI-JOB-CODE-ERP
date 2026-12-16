export const DOCUMENT_KEYS = Object.freeze({
  NIC_COPY: 'nicCopy',
  T10_OR_SALARY_CERTIFICATE: 't10OrSalaryCertificate',
  PENSION_SLIP_OR_STATEMENT: 'pensionSlipOrStatement',
  BANK_INTEREST_CERTIFICATES: 'bankInterestCertificates',
  WHT_AIT_CERTIFICATES: 'whtAitCertificates',
  OTHER_SUPPORTING_DOCUMENTS: 'otherSupportingDocuments',
});

export const DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  {
    key: DOCUMENT_KEYS.NIC_COPY,
    label: 'NIC Copy',
    description: 'National Identity Card copy verification for taxpayer identity.',
  },
  {
    key: DOCUMENT_KEYS.T10_OR_SALARY_CERTIFICATE,
    label: 'T-10 / Salary Certificate',
    description: 'Employer T-10 statement or certified salary confirmation.',
  },
  {
    key: DOCUMENT_KEYS.PENSION_SLIP_OR_STATEMENT,
    label: 'Pension Slip / Statement',
    description: 'Monthly pension slip or annual pension statement.',
  },
  {
    key: DOCUMENT_KEYS.BANK_INTEREST_CERTIFICATES,
    label: 'Bank Interest Certificates',
    description: 'Annual fixed deposit and savings interest confirmation certificates.',
  },
  {
    key: DOCUMENT_KEYS.WHT_AIT_CERTIFICATES,
    label: 'WHT / AIT Certificates',
    description: 'Withholding Tax (WHT) or Advance Income Tax (AIT) certificates.',
  },
  {
    key: DOCUMENT_KEYS.OTHER_SUPPORTING_DOCUMENTS,
    label: 'Other Supporting Documents',
    description: 'Any additional supporting documents or declarations.',
  },
]);

export const DOCUMENT_STATUS_OPTIONS = Object.freeze([
  'Not Provided',
  'Provided',
  'Not Applicable',
]);

export const STORAGE_DISABLED_NOTICE =
  'Firebase Storage is disabled in this version. Actual document upload, download, and attachment functionality will be added in a later version. Use this checklist to track verified physical or external document availability.';

export function createEmptySupportingDocuments() {
  return DOCUMENT_CHECKLIST_ITEMS.reduce((acc, item) => {
    acc[item.key] = {
      checked: false,
      status: 'Not Provided',
      referenceNote: '',
      verifiedByAdmin: false,
      adminNote: '',
    };
    return acc;
  }, {});
}
