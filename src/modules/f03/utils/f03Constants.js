export const MODULE_CODE = 'F03';
export const F03_BASE = '/f03';

export const ROLES = {
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const BOTH = [ROLES.STAFF, ROLES.ADMIN];

export const F03_STATUSES = [
  'Draft',
  'Awaiting ROC Prior Approval',
  'Prior Approval Received',
  'Special Resolution Passed',
  'Submitted to ROC',
  'Resubmission Required',
  'Approved',
  'Rejected',
  'Completed',
];

export const SENSITIVE_STATUSES = ['Approved', 'Rejected', 'Completed'];
export const LOCKED_STATUSES = ['Completed', 'Rejected'];

export const ALLOWED_TRANSITIONS = {
  Draft: ['Awaiting ROC Prior Approval', 'Special Resolution Passed'],
  'Awaiting ROC Prior Approval': ['Prior Approval Received', 'Resubmission Required', 'Rejected'],
  'Prior Approval Received': ['Special Resolution Passed', 'Submitted to ROC'],
  'Special Resolution Passed': ['Submitted to ROC'],
  'Submitted to ROC': ['Approved', 'Resubmission Required', 'Rejected'],
  'Resubmission Required': ['Awaiting ROC Prior Approval', 'Special Resolution Passed', 'Submitted to ROC'],
  Approved: ['Completed'],
  Rejected: [],
  Completed: [],
};

export const COMPANY_TYPES = [
  'Private Limited (PVT)',
  'Public Limited (PLC / PB)',
  'Guarantee Limited (GL)',
  'Unlimited Company',
  'Overseas Company',
  'Other',
];

export const PRIOR_APPROVAL_REQUIRED_OPTIONS = ['Yes', 'No', 'Not Confirmed'];
export const PRIOR_APPROVAL_STATUSES = [
  'Awaiting prior approval',
  'Prior approval received',
  'Prior approval rejected',
  'Prior approval not required',
];

export const MEETING_TYPES = [
  'Extraordinary General Meeting (EGM)',
  'Annual General Meeting (AGM)',
  'Written Resolution (Circular)',
];

export const SUBMISSION_METHODS = [
  'e-ROC Online Portal',
  'ROC Counter Submission',
  'Authorized Company Secretary',
];

export const PAYMENT_REQUIRED_OPTIONS = ['Yes', 'No', 'Not Confirmed'];
export const PAYMENT_STATUSES = [
  'Not Required',
  'Pending',
  'Paid',
  'Partially Paid',
  'Not Confirmed',
];

export const APPROVAL_STATUSES = [
  'Pending',
  'Approved',
  'Rejected',
  'Resubmission Required',
  'Completed',
];

export const YES_NO_NOT_CONFIRMED = ['Yes', 'No', 'Not Confirmed'];

export const F03_DOCUMENT_CATEGORIES = [
  'Special Resolution',
  'Prior ROC Approval',
  'Director NIC Copies',
  'Previous Company Certificate',
  'Form 03',
  'ROC Submission Receipt',
  'Payment Receipt',
  'New Company Certificate',
  'Public Notice Evidence',
  'Other Supporting Documents',
];

export const REMARK_TYPES = [
  'General Remark',
  'Correction Required',
  'ROC Feedback',
  'Rejection Reason',
  'Resubmission Note',
  'Completion Note',
];

export const HISTORY_ACTIONS = {
  CREATED: 'Application Created',
  UPDATED: 'Application Updated',
  STATUS_CHANGED: 'Status Changed',
  DOC_UPLOADED: 'Document Uploaded',
  DOC_REPLACED: 'Document Replaced',
  DOC_REMOVED: 'Document Removed',
  REMARK_ADDED: 'Staff Remark Added',
  ROC_RECORDED: 'ROC Submission Recorded',
  PAYMENT_UPDATED: 'Payment Updated',
  APPROVAL_RECORDED: 'Approval Recorded',
  COMPLETED: 'Application Completed',
  SOFT_DELETED: 'Application Soft Deleted',
  RESTORED: 'Application Restored',
};

export const F03_COLLECTIONS = {
  APPLICATIONS: 'f03Applications',
  HISTORY: 'applicationHistory',
  KEYS: 'f03ApplicationKeys',
  DOCUMENTS: 'f03Documents',
  REMARKS: 'f03Remarks',
};

export const F03_WORKFLOW_CONFIG = {
  maxFileSizeBytes: 5 * 1024 * 1024, // Matches Firebase Storage okFile() 5 MB cap
  allowedFileTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  requireSpecialResolutionDoc: true,
  requireForm03ForSubmission: true,
  requireNewCertificateForCompletion: true,
};
