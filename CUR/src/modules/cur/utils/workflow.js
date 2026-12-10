import { ACTIVITY_ACTIONS, EDITABLE_STATUSES, LIMITS, ROLES, STATUS } from '../constants.js';
import { todayISO } from './format.js';
import { isValidDateStr, validatePayment } from './validation.js';

// Role & Ownership Permission Checks (mirrored strictly by Firestore & Storage Security Rules)
export const isOwner = (app, user) => Boolean(user && app && app.createdBy === user.uid);
export const canCreate = (user) => user?.role === ROLES.STAFF;
export const canView = (app, user) => (
  user?.role === ROLES.ADMIN || (user?.role === ROLES.STAFF && isOwner(app, user))
);
export const canEditForm = (app, user) => (
  user?.role === ROLES.STAFF && isOwner(app, user) && EDITABLE_STATUSES.includes(app?.status)
);
export const canDeleteDraft = (app, user) => (
  user?.role === ROLES.STAFF && isOwner(app, user) && app?.status === STATUS.DRAFT
);
export const canSubmitApplication = (app, user) => canEditForm(app, user);
export const canAdminReview = (app, user) => (
  user?.role === ROLES.ADMIN && app?.status === STATUS.PENDING_VERIFICATION
);
export const canUpdatePayment = (app, user) => (
  user?.role === ROLES.STAFF && isOwner(app, user) && app?.status !== STATUS.COMPLETED
);

export function nextSubmitStatus() {
  return STATUS.PENDING_VERIFICATION;
}

export function submitActionForStatus(currentStatus) {
  return currentStatus === STATUS.CORRECTION_REQUIRED
    ? ACTIVITY_ACTIONS.RESUBMITTED_FOR_VERIFICATION
    : ACTIVITY_ACTIONS.SUBMITTED_FOR_VERIFICATION;
}

// Staff Customs Tracking Workflow (post-Admin-approval)
const TRACKING_STEPS = Object.freeze({
  [STATUS.READY_FOR_CUSTOMS]: {
    key: 'submitToCustoms',
    title: 'Record Customs Submission',
    description: 'After submitting the verified dossier to Sri Lanka Customs, record the official submission reference and date.',
    to: STATUS.SUBMITTED_TO_CUSTOMS,
    action: ACTIVITY_ACTIONS.SUBMITTED_TO_CUSTOMS,
    fields: [
      { name: 'submissionRef', label: 'Customs Submission Reference', type: 'text', required: true },
      { name: 'submittedDate', label: 'Customs Submission Date', type: 'date', required: true },
    ],
  },
  [STATUS.SUBMITTED_TO_CUSTOMS]: {
    key: 'markPendingApproval',
    title: 'Mark as Pending Customs Approval',
    description: 'Update status once Customs acknowledges receipt and the registration is under processing.',
    to: STATUS.PENDING_CUSTOMS_APPROVAL,
    action: ACTIVITY_ACTIONS.MARKED_PENDING_APPROVAL,
    fields: [
      { name: 'pendingApprovalRemarks', label: 'Processing Notes (optional)', type: 'text', required: false },
    ],
  },
  [STATUS.PENDING_CUSTOMS_APPROVAL]: {
    key: 'completeRegistration',
    title: 'Record Final Customs Registration & Complete',
    description: 'Record the official Customs Registration Number and completion date to finalize this application.',
    to: STATUS.COMPLETED,
    action: ACTIVITY_ACTIONS.APPLICATION_COMPLETED,
    fields: [
      { name: 'customsRegNo', label: 'Final Customs Registration Number', type: 'text', required: true },
      { name: 'completionDate', label: 'Completion Date', type: 'date', required: true },
    ],
  },
});

export function trackingStepFor(app, user) {
  if (!app || user?.role !== ROLES.STAFF || !isOwner(app, user)) return null;
  return TRACKING_STEPS[app.status] || null;
}

export function validateTracking(step, values = {}, today = todayISO()) {
  const errors = {};
  if (!step) {
    errors.status = 'No Customs tracking action is permitted for the current status.';
    return errors;
  }

  for (const field of step.fields) {
    const val = String(values[field.name] ?? '').trim();
    if (field.required && !val) {
      errors[field.name] = `${field.label} is required.`;
      continue;
    }
    if (!val) continue;

    if (field.type === 'date') {
      if (!isValidDateStr(val)) {
        errors[field.name] = `Enter a valid ${field.label} (YYYY-MM-DD).`;
      } else if (today && val > today) {
        errors[field.name] = `${field.label} cannot be in the future.`;
      }
    } else if (val.length > 100) {
      errors[field.name] = `${field.label} must be 100 characters or fewer.`;
    }
  }
  return errors;
}

// Admin Review Validation (ready for genuine Admin users)
export function validateReviewDecision(decision, remarks = '') {
  if (!['approve', 'correction'].includes(decision)) {
    return { decision: 'Choose either approve or request correction.' };
  }
  if (decision === 'correction') {
    const trimmed = String(remarks ?? '').trim();
    if (trimmed.length < LIMITS.MIN_REMARKS_LENGTH) {
      return {
        remarks: `Correction remarks are mandatory (minimum ${LIMITS.MIN_REMARKS_LENGTH} characters).`,
      };
    }
  }
  return {};
}

export function statusAfterReview(decision) {
  return decision === 'approve'
    ? STATUS.READY_FOR_CUSTOMS
    : STATUS.CORRECTION_REQUIRED;
}

export function reviewActionForDecision(decision) {
  return decision === 'approve'
    ? ACTIVITY_ACTIONS.APPROVED_FOR_CUSTOMS
    : ACTIVITY_ACTIONS.CORRECTION_REQUESTED;
}

// Complete 7-status SOP v1.1 transition state machine
export const ALLOWED_TRANSITIONS = Object.freeze({
  [STATUS.DRAFT]: [STATUS.PENDING_VERIFICATION],
  [STATUS.PENDING_VERIFICATION]: [STATUS.CORRECTION_REQUIRED, STATUS.READY_FOR_CUSTOMS],
  [STATUS.CORRECTION_REQUIRED]: [STATUS.PENDING_VERIFICATION],
  [STATUS.READY_FOR_CUSTOMS]: [STATUS.SUBMITTED_TO_CUSTOMS],
  [STATUS.SUBMITTED_TO_CUSTOMS]: [STATUS.PENDING_CUSTOMS_APPROVAL],
  [STATUS.PENDING_CUSTOMS_APPROVAL]: [STATUS.COMPLETED],
  [STATUS.COMPLETED]: [],
});

export function canTransition(fromStatus, toStatus, actorRole) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) return false;

  if (actorRole === ROLES.ADMIN) {
    return (
      fromStatus === STATUS.PENDING_VERIFICATION &&
      [STATUS.CORRECTION_REQUIRED, STATUS.READY_FOR_CUSTOMS].includes(toStatus)
    );
  }
  if (actorRole === ROLES.STAFF) {
    if (
      (fromStatus === STATUS.DRAFT || fromStatus === STATUS.CORRECTION_REQUIRED) &&
      toStatus === STATUS.PENDING_VERIFICATION
    ) {
      return true;
    }
    if (fromStatus === STATUS.READY_FOR_CUSTOMS && toStatus === STATUS.SUBMITTED_TO_CUSTOMS) {
      return true;
    }
    if (fromStatus === STATUS.SUBMITTED_TO_CUSTOMS && toStatus === STATUS.PENDING_CUSTOMS_APPROVAL) {
      return true;
    }
    if (fromStatus === STATUS.PENDING_CUSTOMS_APPROVAL && toStatus === STATUS.COMPLETED) {
      return true;
    }
  }
  return false;
}

export { validatePayment };
