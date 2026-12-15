import { EDITABLE_STATUSES, LIMITS, REVIEWABLE_STATUSES, ROLES, STATUS } from '../constants/f20Constants.js';

export const isOwner = (app, user) => Boolean(user && app && app.createdBy === user.uid);
export const canCreate = (user) => user?.role === ROLES.STAFF;
export const canView = (app, user) => user?.role === ROLES.ADMIN || (user?.role === ROLES.STAFF && isOwner(app, user));
export const canEditForm = (app, user) => user?.role === ROLES.STAFF && isOwner(app, user) && EDITABLE_STATUSES.includes(app?.status);
export const canDeleteDraft = (app, user) => user?.role === ROLES.STAFF && isOwner(app, user) && app?.status === STATUS.DRAFT;
export const canSubmitApplication = (app, user) => canEditForm(app, user);

export const canStartReview = (app, user) => (
  user?.role === ROLES.ADMIN && [STATUS.SUBMITTED, STATUS.RESUBMITTED].includes(app?.status)
);

export const canAdminReview = (app, user) => (
  user?.role === ROLES.ADMIN && REVIEWABLE_STATUSES.includes(app?.status)
);

export const canCompleteApplication = (app, user) => (
  user?.role === ROLES.ADMIN && app?.status === STATUS.APPROVED
);

export const nextSubmitStatus = (currentStatus) => (
  currentStatus === STATUS.CORRECTION ? STATUS.RESUBMITTED : STATUS.SUBMITTED
);

export function validateReviewDecision(decision, comments = '') {
  const trimmed = String(comments ?? '').trim();
  if (!['approve', 'correction', 'reject'].includes(decision)) {
    return { decision: 'Choose Approve, Return for Correction, or Reject.' };
  }
  if ((decision === 'correction' || decision === 'reject') && trimmed.length < LIMITS.MIN_COMMENT_LENGTH) {
    return {
      comments: `Review comments are required when returning or rejecting (min ${LIMITS.MIN_COMMENT_LENGTH} characters).`,
    };
  }
  return {};
}

export function statusAfterReviewDecision(decision) {
  if (decision === 'approve') return STATUS.APPROVED;
  if (decision === 'correction') return STATUS.CORRECTION;
  return STATUS.REJECTED;
}

// Complete F20 SOP state machine (mirrors firestore.rules)
export const ALLOWED_TRANSITIONS = Object.freeze({
  [STATUS.DRAFT]: [STATUS.SUBMITTED],
  [STATUS.SUBMITTED]: [STATUS.UNDER_REVIEW, STATUS.CORRECTION, STATUS.APPROVED, STATUS.REJECTED],
  [STATUS.UNDER_REVIEW]: [STATUS.CORRECTION, STATUS.APPROVED, STATUS.REJECTED],
  [STATUS.CORRECTION]: [STATUS.RESUBMITTED],
  [STATUS.RESUBMITTED]: [STATUS.UNDER_REVIEW, STATUS.CORRECTION, STATUS.APPROVED, STATUS.REJECTED],
  [STATUS.APPROVED]: [STATUS.COMPLETED],
  [STATUS.COMPLETED]: [],
  [STATUS.REJECTED]: [],
});
