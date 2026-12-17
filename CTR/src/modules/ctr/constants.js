/**
 * CTR (Corporate Tax Registration) Module Constants & Provisional Business Rules
 *
 * NOTE: Because SOP_CTR.pdf could not be accessed in this workspace session,
 * document checklist items, provisional fee figures, and granular field defaults
 * below are structured for Sri Lanka Corporate Tax Registration and centralized
 * here for straightforward verification against SOP_CTR.pdf.
 */

export const CTR_MODULE_CODE = 'CTR';
export const CTR_MODULE_TITLE = 'Corporate Tax Registration';
export const CTR_REFERENCE_PREFIX = 'CTR';

export const CTR_ROLES = {
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const CTR_STATUS = {
  DRAFT: 'draft',
  PENDING_VERIFICATION: 'pending_verification',
  CORRECTION_REQUIRED: 'correction_required',
  RESUBMITTED: 'resubmitted',
  VERIFIED: 'verified',
  RAMIS_SUBMITTED: 'ramis_submitted',
  TIN_RECORDED: 'tin_recorded',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
};

export const CTR_STATUS_META = {
  [CTR_STATUS.DRAFT]: {
    label: 'Draft',
    tone: 'secondary',
    badgeClass: 'ctr-badge-draft',
    description: 'Application saved in progress and editable by Staff.',
  },
  [CTR_STATUS.PENDING_VERIFICATION]: {
    label: 'Pending Verification',
    tone: 'warning',
    badgeClass: 'ctr-badge-pending',
    description: 'Submitted by Staff and awaiting Administrative review.',
  },
  [CTR_STATUS.CORRECTION_REQUIRED]: {
    label: 'Correction Required',
    tone: 'danger',
    badgeClass: 'ctr-badge-correction',
    description: 'Returned by Admin for correction and resubmission.',
  },
  [CTR_STATUS.RESUBMITTED]: {
    label: 'Resubmitted',
    tone: 'info',
    badgeClass: 'ctr-badge-resubmitted',
    description: 'Corrected by Staff and resubmitted for Administrative review.',
  },
  [CTR_STATUS.VERIFIED]: {
    label: 'Verified',
    tone: 'primary',
    badgeClass: 'ctr-badge-verified',
    description: 'Approved by Admin and ready for RAMIS filing.',
  },
  [CTR_STATUS.RAMIS_SUBMITTED]: {
    label: 'RAMIS Submitted',
    tone: 'info',
    badgeClass: 'ctr-badge-ramis',
    description: 'Filed in RAMIS and awaiting Corporate TIN issuance.',
  },
  [CTR_STATUS.TIN_RECORDED]: {
    label: 'TIN Recorded',
    tone: 'success',
    badgeClass: 'ctr-badge-tin',
    description: 'Corporate TIN recorded and pending final completion sign-off.',
  },
  [CTR_STATUS.COMPLETED]: {
    label: 'Completed',
    tone: 'success',
    badgeClass: 'ctr-badge-completed',
    description: 'Corporate Tax Registration fully completed.',
  },
  [CTR_STATUS.REJECTED]: {
    label: 'Rejected',
    tone: 'danger',
    badgeClass: 'ctr-badge-rejected',
    description: 'Application rejected during Administrative review.',
  },
};

export const CTR_DOCUMENT_STATUS = {
  PENDING: 'document_pending',
  PARTIAL: 'documents_partial',
  COMPLETE: 'documents_complete',
};

export const CTR_DOCUMENT_STATUS_META = {
  [CTR_DOCUMENT_STATUS.PENDING]: {
    label: 'Document Pending',
    badgeClass: 'ctr-doc-badge-pending',
  },
  [CTR_DOCUMENT_STATUS.PARTIAL]: {
    label: 'Document Pending',
    badgeClass: 'ctr-doc-badge-partial',
  },
  [CTR_DOCUMENT_STATUS.COMPLETE]: {
    label: 'Documents Complete',
    badgeClass: 'ctr-doc-badge-complete',
  },
};

export const CTR_PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  PARTIAL: 'partial',
  PAID: 'paid',
};

export const CTR_PAYMENT_STATUS_META = {
  [CTR_PAYMENT_STATUS.UNPAID]: {
    label: 'Unpaid',
    badgeClass: 'ctr-pay-badge-unpaid',
  },
  [CTR_PAYMENT_STATUS.PARTIAL]: {
    label: 'Partial Payment',
    badgeClass: 'ctr-pay-badge-partial',
  },
  [CTR_PAYMENT_STATUS.PAID]: {
    label: 'Paid',
    badgeClass: 'ctr-pay-badge-paid',
  },
};

export const CTR_PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank Transfer / CEFTS' },
  { value: 'cash', label: 'Cash Receipt' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'card', label: 'Card / Online Gateway' },
];

export const CTR_ENTITY_TYPES = [
  { value: 'private_limited', label: 'Private Limited Company (PV)' },
  { value: 'public_limited', label: 'Public Limited Company (PB)' },
  { value: 'guarantee', label: 'Company Limited by Guarantee (GA)' },
  { value: 'foreign_branch', label: 'Overseas / Foreign Company (FC)' },
  { value: 'other_corporate', label: 'Other Corporate Body' },
];

export const CTR_DIRECTOR_DESIGNATIONS = [
  'Director',
  'Managing Director',
  'Executive Director',
  'Non-Executive Director',
  'Chairman',
  'Authorized Officer / Secretary',
];

export const CTR_TAX_YEAR_MONTHS = [
  'March 31 (Standard Tax Year)',
  'December 31',
  'June 30',
  'September 30',
];

/**
 * Provisional CTR fee structure pending SOP_CTR.pdf verification.
 */
export const CTR_PROVISIONAL_FEE_SCHEDULE = {
  currency: 'LKR',
  isProvisional: true,
  baseByEntityType: {
    private_limited: 15000,
    public_limited: 25000,
    guarantee: 15000,
    foreign_branch: 30000,
    other_corporate: 18000,
  },
  includedDirectorsCount: 2,
  extraDirectorFee: 2500,
  expeditedProcessingFee: 7500,
  governmentFilingFee: 0,
};

/**
 * Provisional CTR supporting documents checklist pending SOP_CTR.pdf verification.
 */
export const CTR_DOCUMENT_CHECKLIST = [
  {
    key: 'incorporation_certificate',
    label: 'Certificate of Incorporation',
    description: 'Certified copy issued by the Department of Registrar of Companies.',
    required: true,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
  {
    key: 'directors_register',
    label: 'Form 1 / Form 20 (Statement of Directors)',
    description: 'Latest official register confirming current board of directors.',
    required: true,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
  {
    key: 'articles_of_association',
    label: 'Articles of Association',
    description: 'Registered Articles of Association of the corporate entity.',
    required: true,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
  {
    key: 'director_ids',
    label: "Directors' NIC / Passport Copies",
    description: 'Combined clear copy of national identity cards or passports for all directors.',
    required: true,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
  {
    key: 'board_resolution',
    label: 'Board Resolution / Authorization Letter',
    description: 'Signed authorization for SCBC to handle RAMIS Corporate Tax registration.',
    required: false,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
  {
    key: 'address_proof',
    label: 'Proof of Registered Business Address',
    description: 'Utility bill, lease agreement, or Form 13 registered office confirmation.',
    required: false,
    acceptedFormats: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeMb: 10,
  },
];

export const CTR_FORM_STEPS = [
  {
    number: 1,
    key: 'company',
    title: 'Company & Tax Profile',
    subtitle: 'Corporate registration details & primary contact',
  },
  {
    number: 2,
    key: 'directors',
    title: "Directors' Information",
    subtitle: 'Dynamic board of directors & officer details',
  },
  {
    number: 3,
    key: 'documents',
    title: 'Supporting Documents',
    subtitle: 'Required document verification & status',
  },
  {
    number: 4,
    key: 'review',
    title: 'Fees, Payment & Review',
    subtitle: 'Fee breakdown, payment tracking & submission',
  },
];

export const CTR_SUBMISSION_MODE = {
  STANDARD: 'standard',
  DEV_DUMMY_WITHOUT_DOCUMENTS: 'dev_dummy_without_documents',
};
