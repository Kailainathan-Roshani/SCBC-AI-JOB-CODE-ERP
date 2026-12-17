import { CTR_ROLES, CTR_STATUS } from '../constants';

export const ALLOWED_TRANSITIONS = {
  [CTR_STATUS.DRAFT]: [CTR_STATUS.PENDING_VERIFICATION],
  [CTR_STATUS.PENDING_VERIFICATION]: [
    CTR_STATUS.VERIFIED,
    CTR_STATUS.CORRECTION_REQUIRED,
    CTR_STATUS.REJECTED,
  ],
  [CTR_STATUS.CORRECTION_REQUIRED]: [CTR_STATUS.RESUBMITTED],
  [CTR_STATUS.RESUBMITTED]: [
    CTR_STATUS.VERIFIED,
    CTR_STATUS.CORRECTION_REQUIRED,
    CTR_STATUS.REJECTED,
  ],
  [CTR_STATUS.VERIFIED]: [CTR_STATUS.RAMIS_SUBMITTED, CTR_STATUS.CORRECTION_REQUIRED],
  [CTR_STATUS.RAMIS_SUBMITTED]: [CTR_STATUS.TIN_RECORDED],
  [CTR_STATUS.TIN_RECORDED]: [CTR_STATUS.COMPLETED],
  [CTR_STATUS.COMPLETED]: [],
  [CTR_STATUS.REJECTED]: [],
};

export const ROLE_TRANSITIONS = {
  [CTR_ROLES.STAFF]: {
    [CTR_STATUS.DRAFT]: [CTR_STATUS.PENDING_VERIFICATION],
    [CTR_STATUS.CORRECTION_REQUIRED]: [CTR_STATUS.RESUBMITTED],
  },
  [CTR_ROLES.ADMIN]: {
    [CTR_STATUS.PENDING_VERIFICATION]: [
      CTR_STATUS.VERIFIED,
      CTR_STATUS.CORRECTION_REQUIRED,
      CTR_STATUS.REJECTED,
    ],
    [CTR_STATUS.RESUBMITTED]: [
      CTR_STATUS.VERIFIED,
      CTR_STATUS.CORRECTION_REQUIRED,
      CTR_STATUS.REJECTED,
    ],
    [CTR_STATUS.VERIFIED]: [CTR_STATUS.RAMIS_SUBMITTED, CTR_STATUS.CORRECTION_REQUIRED],
    [CTR_STATUS.RAMIS_SUBMITTED]: [CTR_STATUS.TIN_RECORDED],
    [CTR_STATUS.TIN_RECORDED]: [CTR_STATUS.COMPLETED],
  },
};

export function isEditableStatus(status, role) {
  if (role === CTR_ROLES.STAFF) {
    return status === CTR_STATUS.DRAFT || status === CTR_STATUS.CORRECTION_REQUIRED;
  }
  if (role === CTR_ROLES.ADMIN) {
    return status === CTR_STATUS.DRAFT || status === CTR_STATUS.CORRECTION_REQUIRED;
  }
  return false;
}

export function canTransition(fromStatus, toStatus, role) {
  if (!fromStatus || !toStatus) {
    return { allowed: false, reason: 'Source and target statuses are required.' };
  }

  const validTargets = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!validTargets.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Workflow transition from "${fromStatus}" to "${toStatus}" is not permitted.`,
    };
  }

  const roleTargets = ROLE_TRANSITIONS[role]?.[fromStatus] || [];
  if (!roleTargets.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Role "${role || 'unknown'}" is not authorized to move status from "${fromStatus}" to "${toStatus}".`,
    };
  }

  return { allowed: true, reason: null };
}

export function getAvailableTransitions(currentStatus, role) {
  return ROLE_TRANSITIONS[role]?.[currentStatus] || [];
}
