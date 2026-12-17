export const DOCUMENT_AVAILABILITY = {
  AVAILABLE: 'Available',
  PENDING: 'Pending',
  NOT_APPLICABLE: 'Not Applicable',
};

export const DOCUMENT_AVAILABILITY_LIST = [
  DOCUMENT_AVAILABILITY.AVAILABLE,
  DOCUMENT_AVAILABILITY.PENDING,
  DOCUMENT_AVAILABILITY.NOT_APPLICABLE,
];

export const ITFD_DOCUMENT_CATEGORIES = [
  {
    key: 'nicPassportCopy',
    label: 'NIC / Passport Copy',
    requiredForSubmit: true,
    description:
      'Copy of valid Sri Lankan NIC (9-digit V/X or 12-digit) or Passport matching Step 1 details.',
  },
  {
    key: 'directorProof',
    label: 'Form 20 or Form 1 — Director Proof',
    requiredForSubmit: true,
    description:
      'Certified Form 20 or Form 1 evidencing appointment as Director of the linked company.',
  },
  {
    key: 'directorFeeVouchers',
    label: 'Director Fee Vouchers',
    requiredForSubmit: false,
    description:
      'Vouchers or payment schedules supporting Director Fees declared for the assessment year.',
  },
  {
    key: 'salaryVouchers',
    label: 'Salary Vouchers',
    requiredForSubmit: false,
    description:
      'Salary vouchers, pay slips, or T10 certificates from the linked company.',
  },
  {
    key: 'bankStatements',
    label: 'Personal Bank Statements',
    requiredForSubmit: false,
    description:
      'Relevant personal bank statements supporting declared director and personal income.',
  },
];

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

export const ALLOWED_DOCUMENT_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const MAX_DOCUMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
