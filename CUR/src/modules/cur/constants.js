// CUR (Customs Registration) module constants — aligned with CUR SOP v1.1.

export const MODULE_CODE = 'CUR';
export const MODULE_LABEL = 'Customs Registration';
export const CUR_BASE = '/cur';

export const COLLECTION = 'cur_applications';
export const ACTIVITY_COLLECTION = 'cur_activity';
export const COUNTER_COLLECTION = 'counters';
export const COUNTER_DOC_ID = 'cur_applications';

export const ROLES = Object.freeze({
  STAFF: 'staff',
  ADMIN: 'admin',
});

// Exact seven official workflow statuses (SOP v1.1)
export const STATUS = Object.freeze({
  DRAFT: 'Draft',
  PENDING_VERIFICATION: 'Pending Verification',
  CORRECTION_REQUIRED: 'Correction Required',
  READY_FOR_CUSTOMS: 'Ready for Customs Submission',
  SUBMITTED_TO_CUSTOMS: 'Submitted to Customs',
  PENDING_CUSTOMS_APPROVAL: 'Pending Customs Approval',
  COMPLETED: 'Completed',
});

export const STATUS_LIST = Object.freeze(Object.values(STATUS));

export const EDITABLE_STATUSES = Object.freeze([
  STATUS.DRAFT,
  STATUS.CORRECTION_REQUIRED,
]);

export const STATUS_BADGE = Object.freeze({
  [STATUS.DRAFT]: 'secondary',
  [STATUS.PENDING_VERIFICATION]: 'warning text-dark',
  [STATUS.CORRECTION_REQUIRED]: 'danger',
  [STATUS.READY_FOR_CUSTOMS]: 'info text-dark',
  [STATUS.SUBMITTED_TO_CUSTOMS]: 'primary',
  [STATUS.PENDING_CUSTOMS_APPROVAL]: 'primary',
  [STATUS.COMPLETED]: 'success',
});

export const APPLICANT_TYPES = Object.freeze([
  'Sole Proprietorship',
  'Private Limited Company',
  'Partnership',
]);

export const REGISTRATION_TYPES = Object.freeze([
  'Importer',
  'Exporter',
  'Both Importer & Exporter',
]);

export const PAYMENT_STATUS = Object.freeze(['Unpaid', 'Partial', 'Paid']);

export const PAYMENT_BADGE = Object.freeze({
  Unpaid: 'secondary',
  Partial: 'warning text-dark',
  Paid: 'success',
});

export const ACCOUNT_TYPES = Object.freeze([
  'Current Account',
  'Savings Account',
  'Foreign Currency Account (FCA)',
  'Business Account',
]);

export const COMMERCIAL_BANKS = Object.freeze([
  'Bank of Ceylon (BOC)',
  "People's Bank",
  'Commercial Bank of Ceylon',
  'Hatton National Bank (HNB)',
  'Sampath Bank',
  'Seylan Bank',
  'Nations Trust Bank (NTB)',
  'DFCC Bank',
  'NDB Bank',
  'Pan Asia Banking Corporation',
  'Union Bank of Colombo',
  'HSBC Sri Lanka',
  'Standard Chartered Bank',
  'Cargills Bank',
  'Amana Bank',
]);

export const DISTRICTS = Object.freeze([
  'Ampara',
  'Anuradhapura',
  'Badulla',
  'Batticaloa',
  'Colombo',
  'Galle',
  'Gampaha',
  'Hambantota',
  'Jaffna',
  'Kalutara',
  'Kandy',
  'Kegalle',
  'Kilinochchi',
  'Kurunegala',
  'Mannar',
  'Matale',
  'Matara',
  'Monaragala',
  'Mullaitivu',
  'Nuwara Eliya',
  'Polonnaruwa',
  'Puttalam',
  'Ratnapura',
  'Trincomalee',
  'Vavuniya',
]);

export const DOC_TYPES = Object.freeze([
  {
    key: 'businessRegistration',
    label: 'Business Registration Certificate / Certificate of Incorporation',
    required: true,
    multiple: false,
    help: 'Certified copy of the valid Business Registration or Certificate of Incorporation.',
  },
  {
    key: 'form1Or20',
    label: 'Form 1 / Form 20',
    required: false,
    conditionalOn: 'Private Limited Company',
    multiple: true,
    help: 'Mandatory when Applicant Type is Private Limited Company.',
  },
  {
    key: 'nicPassport',
    label: 'NIC / Passport Copies',
    required: true,
    multiple: true,
    help: 'Clear copies of NIC or Passport for each Proprietor / Director.',
  },
  {
    key: 'tinCertificate',
    label: 'TIN Certificate',
    required: true,
    multiple: false,
    help: 'Taxpayer Identification Number (TIN) certificate issued by IRD.',
  },
  {
    key: 'vatCertificate',
    label: 'VAT Certificate',
    required: false,
    conditionalOn: 'vatNumber',
    multiple: false,
    help: 'Mandatory when a VAT Registration Number is entered.',
  },
  {
    key: 'bankConfirmation',
    label: 'Bank Confirmation Letter / Recent Bank Statement',
    required: true,
    multiple: false,
    help: 'Official bank confirmation letter or recent commercial bank statement.',
  },
  {
    key: 'addressProof',
    label: 'Address Proof',
    required: false,
    multiple: false,
    help: 'Optional, subject to supervisor confirmation.',
  },
]);

export const DOC_KEYS = Object.freeze(DOC_TYPES.map((d) => d.key));

export const STEPS = Object.freeze([
  { n: 1, title: 'Applicant & Business' },
  { n: 2, title: 'Proprietors / Directors' },
  { n: 3, title: 'Tax & Bank Details' },
  { n: 4, title: 'Supporting Documents' },
  { n: 5, title: 'Fee & Payment' },
]);

// Exact append-only cur_activity action names (SOP v1.1)
export const ACTIVITY_ACTIONS = Object.freeze({
  APPLICATION_CREATED: 'APPLICATION_CREATED',
  APPLICATION_UPDATED: 'APPLICATION_UPDATED',
  DOCUMENT_UPLOADED: 'DOCUMENT_UPLOADED',
  DOCUMENT_REPLACED: 'DOCUMENT_REPLACED',
  DOCUMENT_DELETED: 'DOCUMENT_DELETED',
  SUBMITTED_FOR_VERIFICATION: 'SUBMITTED_FOR_VERIFICATION',
  CORRECTION_REQUESTED: 'CORRECTION_REQUESTED',
  RESUBMITTED_FOR_VERIFICATION: 'RESUBMITTED_FOR_VERIFICATION',
  APPROVED_FOR_CUSTOMS: 'APPROVED_FOR_CUSTOMS',
  SUBMITTED_TO_CUSTOMS: 'SUBMITTED_TO_CUSTOMS',
  MARKED_PENDING_APPROVAL: 'MARKED_PENDING_APPROVAL',
  APPLICATION_COMPLETED: 'APPLICATION_COMPLETED',
});

export const ACTIVITY_ACTION_LIST = Object.freeze(Object.values(ACTIVITY_ACTIONS));

export const LIMITS = Object.freeze({
  MIN_PROPRIETORS: 1,
  MIN_REMARKS_LENGTH: 5,
  MAX_FILE_MB: 10,
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  ALLOWED_MIME: Object.freeze(['application/pdf', 'image/jpeg', 'image/png']),
  ALLOWED_EXT: Object.freeze(['.pdf', '.jpg', '.jpeg', '.png']),
});
