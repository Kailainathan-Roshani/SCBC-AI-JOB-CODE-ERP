// F20 Module Constants — strictly derived from the F20 Internal Operational Workflow SOP.
export const MODULE_CODE = 'F20';
export const F20_BASE = '/f20';
export const DEMO_MODE =
  import.meta.env.VITE_F20_SHARED_TESTING === 'true';

export const COLLECTION = 'f20_applications';

export const ACTIVITY_COLLECTION = 'f20_activity';

export const COUNTER_COLLECTION = 'counters';

export const ROLES = Object.freeze({
  STAFF: 'staff',
  ADMIN: 'admin',
});

// Exact 8 proposed statuses from SOP Section 9
export const STATUS = Object.freeze({
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  CORRECTION: 'Correction Required',
  RESUBMITTED: 'Resubmitted',
  APPROVED: 'Approved',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
});

export const STATUS_LIST = Object.values(STATUS);
export const EDITABLE_STATUSES = [STATUS.DRAFT, STATUS.CORRECTION];
export const REVIEWABLE_STATUSES = [STATUS.SUBMITTED, STATUS.UNDER_REVIEW, STATUS.RESUBMITTED];
export const TERMINAL_STATUSES = [STATUS.COMPLETED, STATUS.REJECTED];

export const STATUS_BADGE = Object.freeze({
  [STATUS.DRAFT]: 'secondary',
  [STATUS.SUBMITTED]: 'info text-dark',
  [STATUS.UNDER_REVIEW]: 'primary',
  [STATUS.CORRECTION]: 'warning text-dark',
  [STATUS.RESUBMITTED]: 'info text-dark',
  [STATUS.APPROVED]: 'success',
  [STATUS.COMPLETED]: 'success',
  [STATUS.REJECTED]: 'danger',
});

// General internal operational categories (no invented statutory forms or government workflows)
export const SERVICE_CATEGORIES = [
  'Client Advisory & Onboarding',
  'Internal Document Coordination',
  'Client Record & Compliance Follow-up',
  'Operational Review Request',
  'General Consultancy Service',
];

export const PRIORITIES = ['Normal', 'High', 'Urgent'];

export const PRIORITY_BADGE = Object.freeze({
  Normal: 'secondary',
  High: 'warning text-dark',
  Urgent: 'danger',
});

// Supporting document buckets from SOP Section 7 (no invented government statutory forms)
export const DOC_CATEGORIES = [
  {
    key: 'supportingFiles',
    label: 'Primary Supporting Documents',
    required: true,
    multiple: true,
    help: 'Core client or operational documents supporting this F20 application (at least 1 required to submit).',
  },
  {
    key: 'clientIdentification',
    label: 'Client Identification / Authorization',
    required: false,
    multiple: true,
    help: 'Client NIC, passport, or authorization letters where applicable.',
  },
  {
    key: 'correspondence',
    label: 'Correspondence & Additional Files',
    required: false,
    multiple: true,
    help: 'Supporting emails, signed confirmations, or additional reference files.',
  },
];

export const STEPS = [
  { n: 1, title: 'Client Information' },
  { n: 2, title: 'F20 Details' },
  { n: 3, title: 'Documents' },
  { n: 4, title: 'Check & Submit' },
];

export const LIMITS = Object.freeze({
  MIN_COMMENT_LENGTH: 5,
  MAX_FILE_MB: 10,
  ALLOWED_MIME: ['application/pdf', 'image/jpeg', 'image/png'],
});
