import { ITFB_STATUS } from './statuses.js';

/**
 * Strict ITFB status transition graph.
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  [ITFB_STATUS.DRAFT]: [ITFB_STATUS.PENDING_VERIFICATION],
  [ITFB_STATUS.PENDING_VERIFICATION]: [
    ITFB_STATUS.CORRECTION_REQUIRED,
    ITFB_STATUS.READY_FOR_RAMIS,
  ],
  [ITFB_STATUS.CORRECTION_REQUIRED]: [ITFB_STATUS.PENDING_VERIFICATION],
  [ITFB_STATUS.READY_FOR_RAMIS]: [ITFB_STATUS.SUBMITTED_TO_RAMIS],
  [ITFB_STATUS.SUBMITTED_TO_RAMIS]: [ITFB_STATUS.COMPLETED],
  [ITFB_STATUS.COMPLETED]: [],
});

export const WORKFLOW_STEPS = [
  ITFB_STATUS.DRAFT,
  ITFB_STATUS.PENDING_VERIFICATION,
  ITFB_STATUS.READY_FOR_RAMIS,
  ITFB_STATUS.SUBMITTED_TO_RAMIS,
  ITFB_STATUS.COMPLETED,
];

export function canTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function assertValidTransition(fromStatus, toStatus) {
  if (!canTransition(fromStatus, toStatus)) {
    throw new Error(
      `Invalid ITFB workflow transition from "${fromStatus}" to "${toStatus}".`
    );
  }
}

export function isEditableStatus(status) {
  return (
    status === ITFB_STATUS.DRAFT ||
    status === ITFB_STATUS.CORRECTION_REQUIRED
  );
}

export function isDeletableStatus(status) {
  return status === ITFB_STATUS.DRAFT;
}

export function isPaymentEditableStatus(status) {
  return status !== ITFB_STATUS.COMPLETED;
}
