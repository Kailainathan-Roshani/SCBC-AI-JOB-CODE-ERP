export const APPLICATION_STATUSES = Object.freeze({
  DRAFT: 'Draft',
  PENDING_VERIFICATION: 'Pending Verification',
  CORRECTION_REQUIRED: 'Correction Required',
  READY_FOR_RAMIS: 'Ready for RAMIS Submission',
  SUBMITTED_TO_RAMIS: 'Submitted to RAMIS',
  COMPLETED: 'Completed',
});

export const STATUS_LIST = Object.freeze([
  APPLICATION_STATUSES.DRAFT,
  APPLICATION_STATUSES.PENDING_VERIFICATION,
  APPLICATION_STATUSES.CORRECTION_REQUIRED,
  APPLICATION_STATUSES.READY_FOR_RAMIS,
  APPLICATION_STATUSES.SUBMITTED_TO_RAMIS,
  APPLICATION_STATUSES.COMPLETED,
]);

export const ALLOWED_TRANSITIONS = Object.freeze({
  [APPLICATION_STATUSES.DRAFT]: [APPLICATION_STATUSES.PENDING_VERIFICATION],
  [APPLICATION_STATUSES.PENDING_VERIFICATION]: [
    APPLICATION_STATUSES.CORRECTION_REQUIRED,
    APPLICATION_STATUSES.READY_FOR_RAMIS,
  ],
  [APPLICATION_STATUSES.CORRECTION_REQUIRED]: [
    APPLICATION_STATUSES.PENDING_VERIFICATION,
  ],
  [APPLICATION_STATUSES.READY_FOR_RAMIS]: [
    APPLICATION_STATUSES.SUBMITTED_TO_RAMIS,
  ],
  [APPLICATION_STATUSES.SUBMITTED_TO_RAMIS]: [APPLICATION_STATUSES.COMPLETED],
  [APPLICATION_STATUSES.COMPLETED]: [],
});

export const STATUS_META = Object.freeze({
  [APPLICATION_STATUSES.DRAFT]: {
    label: 'Draft',
    badgeClass: 'scbc-badge-draft',
    color: '#94A3B8',
    statKey: 'draft',
    description: 'Saved in progress and not yet submitted for verification.',
  },
  [APPLICATION_STATUSES.PENDING_VERIFICATION]: {
    label: 'Pending Verification',
    badgeClass: 'scbc-badge-pending',
    color: '#EAB308',
    statKey: 'pendingVerification',
    description: 'Submitted and awaiting admin verification.',
  },
  [APPLICATION_STATUSES.CORRECTION_REQUIRED]: {
    label: 'Correction Required',
    badgeClass: 'scbc-badge-correction',
    color: '#F97316',
    statKey: 'correctionRequired',
    description: 'Returned by admin for client or document corrections.',
  },
  [APPLICATION_STATUSES.READY_FOR_RAMIS]: {
    label: 'Ready for RAMIS Submission',
    badgeClass: 'scbc-badge-ready',
    color: '#22D3EE',
    statKey: 'readyForRamis',
    description: 'Verified and approved for RAMIS entry.',
  },
  [APPLICATION_STATUSES.SUBMITTED_TO_RAMIS]: {
    label: 'Submitted to RAMIS',
    badgeClass: 'scbc-badge-submitted',
    color: '#3B82F6',
    statKey: 'submittedToRamis',
    description: 'RAMIS reference recorded; awaiting final completion.',
  },
  [APPLICATION_STATUSES.COMPLETED]: {
    label: 'Completed',
    badgeClass: 'scbc-badge-completed',
    color: '#10B981',
    statKey: 'completed',
    description: 'ITFC filing and RAMIS tracking completed.',
  },
});

export function canTransitionStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function isEditableApplicationStatus(status) {
  return (
    status === APPLICATION_STATUSES.DRAFT ||
    status === APPLICATION_STATUSES.CORRECTION_REQUIRED
  );
}

export function isDeletableApplicationStatus(status) {
  return status === APPLICATION_STATUSES.DRAFT;
}
