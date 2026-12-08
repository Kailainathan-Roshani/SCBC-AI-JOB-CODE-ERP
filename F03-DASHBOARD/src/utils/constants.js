// Central place for every list / rule that staff might want to adjust.

export const STATUSES = [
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

// badge = CSS modifier class (see styles/app.css + base.css)
export const STATUS_META = {
  'Draft': { badge: 'muted' }, // grey
  'Awaiting ROC Prior Approval': { badge: 'gold' }, // pending – gold
  'Prior Approval Received': { badge: 'gold' },
  'Special Resolution Passed': { badge: 'gold' },
  'Submitted to ROC': { badge: 'cyan' },
  'Resubmission Required': { badge: 'orange' },
  'Approved': { badge: 'ok' }, // emerald
  'Rejected': { badge: 'bad' }, // red
  'Completed': { badge: 'green' },
};

// How far along the workflow a status is. Drives required fields / documents.
export const STAGE_RANK = {
  'Draft': 0,
  'Awaiting ROC Prior Approval': 1,
  'Prior Approval Received': 2,
  'Special Resolution Passed': 3,
  'Submitted to ROC': 4,
  'Resubmission Required': 4,
  'Rejected': 4,
  'Approved': 5,
  'Completed': 6,
};

export const PENDING_STATUSES = [
  'Awaiting ROC Prior Approval',
  'Prior Approval Received',
  'Special Resolution Passed',
  'Submitted to ROC',
];
export const APPROVED_STATUSES = ['Approved', 'Completed'];
export const REJECTED_STATUSES = ['Rejected', 'Resubmission Required'];

// Steps shown in the progress timeline on the View page.
export const PROGRESS_STEPS = [
  'Draft',
  'Awaiting ROC Prior Approval',
  'Prior Approval Received',
  'Special Resolution Passed',
  'Submitted to ROC',
  'Approved',
  'Completed',
];

export const COMPANY_TYPES = ['Private Limited', 'Public Limited', 'Guarantee Limited', 'Other'];
export const FEE_STATUSES = ['Not Recorded', 'Pending', 'Paid'];
export const YES_NO = ['No', 'Yes'];
export const NOTICE_EVIDENCE_STATUSES = ['Not Recorded', 'Pending', 'Received'];

// Registration-number prefixes accepted by the format check (editable in Settings).
export const REG_NO_PREFIXES = ['PV', 'PB', 'PBS', 'PVS', 'PQ', 'GA', 'OS', 'FC', 'NR', 'NPVS'];

export const DOC_CATEGORIES = [
  { key: 'specialResolution', label: 'Special Resolution Copy' },
  { key: 'priorApproval', label: 'ROC Prior Approval Copy' },
  { key: 'directorNic', label: 'Director NIC Copies' },
  { key: 'previousCertificate', label: 'Previous Certificate of Incorporation' },
  { key: 'form03', label: 'Form 03 Copy' },
  { key: 'submissionReceipt', label: 'ROC Submission Receipt' },
  { key: 'newCertificate', label: 'New Certificate of Incorporation' },
  { key: 'publicNotice', label: 'Public Notice Evidence' },
  { key: 'other', label: 'Other Supporting Documents' },
];
export const DOC_LABEL = Object.fromEntries(DOC_CATEGORIES.map((c) => [c.key, c.label]));

// Documents required before an application may be placed in a given status.
export function defaultDocsFor(status) {
  const rank = STAGE_RANK[status] ?? 0;
  const out = [];
  if (rank >= 2) out.push('priorApproval');
  if (rank >= 3) out.push('specialResolution');
  if (rank >= 4) out.push('directorNic', 'previousCertificate', 'form03');
  if (status === 'Approved' || status === 'Completed') out.push('submissionReceipt');
  if (status === 'Completed') out.push('newCertificate');
  return out;
}

// File upload rules
export const MAX_FILE_MB = Number(import.meta.env?.VITE_MAX_FILE_MB) || 5;
export const MAX_FILE_MB_LIMIT = 25; // settings cannot raise the limit above this
export const ALLOWED_FILES = {
  pdf: ['application/pdf'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
};

export const PAGE_SIZE = 10;
export const COLLECTION_APPS = 'f03Applications';
export const COLLECTION_HISTORY = 'applicationHistory';

export const COLLECTION_STAFF = 'staff';
export const COLLECTION_AUDIT = 'auditLogs';
export const COLLECTION_NOTIFICATIONS = 'notifications';
export const COLLECTION_SETTINGS = 'f03Settings';

/* ---------- office-configurable settings (runtime) ----------
   Legal requirements (a special resolution and ROC prior approval for a name change, the status workflow itself)
   are NOT configurable. Only the preferences below can be changed from Settings & F03 Rules. */
export const DEFAULT_SETTINGS = {
  statusLabels: {},
  companyTypes: [...COMPANY_TYPES],
  docChecklist: Object.fromEntries(STATUSES.map((s) => [s, defaultDocsFor(s)])),
  maxFileMb: MAX_FILE_MB,
  regPrefixes: [...REG_NO_PREFIXES],
  refFormat: { prefix: 'F03', includeYear: true, digits: 4 },
};

export const runtime = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

/** Merge saved settings over the defaults (so missing / older documents still work). */
export function normalizeSettings(saved = {}) {
  const d = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  const clean = (arr, fallback) => (Array.isArray(arr) && arr.length ? arr.map((x) => String(x).trim()).filter(Boolean) : fallback);
  return {
    statusLabels: { ...d.statusLabels, ...(saved.statusLabels || {}) },
    companyTypes: clean(saved.companyTypes, d.companyTypes),
    docChecklist: { ...d.docChecklist, ...(saved.docChecklist || {}) },
    maxFileMb: Math.min(MAX_FILE_MB_LIMIT, Math.max(0.1, Number(saved.maxFileMb) || d.maxFileMb)),
    regPrefixes: clean(saved.regPrefixes, d.regPrefixes).map((x) => x.toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean),
    refFormat: { ...d.refFormat, ...(saved.refFormat || {}) },
  };
}

export function applySettings(saved) {
  Object.assign(runtime, normalizeSettings(saved));
  return runtime;
}

export const statusLabel = (status) => runtime.statusLabels[status] || status;

/** Documents required before an application may be placed in a given status (from the Settings checklist). */
export function requiredDocsFor(status) {
  return runtime.docChecklist[status] ?? defaultDocsFor(status);
}

export function formatRefNo(n, year = new Date().getFullYear(), fmt = runtime.refFormat) {
  const num = String(n).padStart(Math.max(1, Number(fmt.digits) || 4), '0');
  return [fmt.prefix || 'F03', fmt.includeYear ? year : null, num].filter(Boolean).join('-');
}

// audit action types
export const AUDIT_TYPES = [
  'Application Created', 'Application Updated', 'Application Deleted', 'Application Restored',
  'Document Uploaded', 'Document Removed', 'Application Status Changed',
  'ROC Submission Details Updated', 'ROC Approval Details Updated', 'Application Completed',
  'Staff Added', 'Staff Updated', 'Staff Deactivated', 'Settings Changed',
];
export const EVENT_TO_AUDIT = {
  created: 'Application Created', updated: 'Application Updated', deleted: 'Application Deleted', restored: 'Application Restored',
  document_added: 'Document Uploaded', document_removed: 'Document Removed', status_changed: 'Application Status Changed',
  roc_submission: 'ROC Submission Details Updated', approval: 'ROC Approval Details Updated', completion: 'Application Completed',
};
