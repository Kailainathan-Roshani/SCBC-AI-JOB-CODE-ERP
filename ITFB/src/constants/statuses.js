export const ITFB_STATUS = Object.freeze({
  DRAFT: 'Draft',
  PENDING_VERIFICATION: 'Pending Verification',
  CORRECTION_REQUIRED: 'Correction Required',
  READY_FOR_RAMIS: 'Ready for RAMIS Submission',
  SUBMITTED_TO_RAMIS: 'Submitted to RAMIS',
  COMPLETED: 'Completed',
});

export const ITFB_STATUS_ORDER = [
  ITFB_STATUS.DRAFT,
  ITFB_STATUS.PENDING_VERIFICATION,
  ITFB_STATUS.CORRECTION_REQUIRED,
  ITFB_STATUS.READY_FOR_RAMIS,
  ITFB_STATUS.SUBMITTED_TO_RAMIS,
  ITFB_STATUS.COMPLETED,
];

export const STATUS_META = Object.freeze({
  [ITFB_STATUS.DRAFT]: {
    label: ITFB_STATUS.DRAFT,
    badgeClass: 'scbc-badge-draft',
    accentColor: '#94A3B8',
    shortHint: 'Saved in progress before submission',
  },
  [ITFB_STATUS.PENDING_VERIFICATION]: {
    label: ITFB_STATUS.PENDING_VERIFICATION,
    badgeClass: 'scbc-badge-pending',
    accentColor: '#22D3EE',
    shortHint: 'Awaiting admin verification',
  },
  [ITFB_STATUS.CORRECTION_REQUIRED]: {
    label: ITFB_STATUS.CORRECTION_REQUIRED,
    badgeClass: 'scbc-badge-correction',
    accentColor: '#EAB308',
    shortHint: 'Returned with remarks for applicant correction',
  },
  [ITFB_STATUS.READY_FOR_RAMIS]: {
    label: ITFB_STATUS.READY_FOR_RAMIS,
    badgeClass: 'scbc-badge-ready',
    accentColor: '#38BDF8',
    shortHint: 'Verified and approved for RAMIS filing',
  },
  [ITFB_STATUS.SUBMITTED_TO_RAMIS]: {
    label: ITFB_STATUS.SUBMITTED_TO_RAMIS,
    badgeClass: 'scbc-badge-ramis',
    accentColor: '#A78BFA',
    shortHint: 'Filed in RAMIS; awaiting final completion',
  },
  [ITFB_STATUS.COMPLETED]: {
    label: ITFB_STATUS.COMPLETED,
    badgeClass: 'scbc-badge-completed',
    accentColor: '#10B981',
    shortHint: 'Processing completed',
  },
});

export function getStatusMeta(status) {
  return (
    STATUS_META[status] || {
      label: status || 'Unknown',
      badgeClass: 'scbc-badge-draft',
      accentColor: '#94A3B8',
      shortHint: '',
    }
  );
}
