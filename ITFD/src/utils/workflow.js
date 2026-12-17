import {
  APPLICATION_STATUS,
  WORKFLOW_TRANSITIONS,
} from '../constants/statuses';

export function canTransitionStatus(fromStatus, toStatus) {
  if (!fromStatus || !toStatus) return false;
  const allowed = WORKFLOW_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function assertValidTransition(fromStatus, toStatus) {
  if (!canTransitionStatus(fromStatus, toStatus)) {
    throw new Error(
      `Invalid workflow transition from "${fromStatus || 'Unknown'}" to "${toStatus || 'Unknown'}".`
    );
  }
}

export function isEditableStatus(status) {
  return (
    status === APPLICATION_STATUS.DRAFT ||
    status === APPLICATION_STATUS.CORRECTION_REQUIRED
  );
}

export function isDeletableStatus(status) {
  return status === APPLICATION_STATUS.DRAFT;
}

export function canUserAccessProduction(user, isSharedTesting) {
  if (isSharedTesting) return Boolean(user?.uid);
  return Boolean(
    user?.uid &&
      !user?.isAnonymous &&
      user?.active === true &&
      (user?.role === 'staff' || user?.role === 'admin')
  );
}

export function canUserEditApplication(app, user, isSharedTesting) {
  if (!app || !isEditableStatus(app.status)) return false;
  if (isSharedTesting) return Boolean(user?.uid);
  if (!canUserAccessProduction(user, false)) return false;
  return user.role === 'admin' || app.createdBy === user.uid;
}

export function canUserDeleteDraft(app, user, isSharedTesting) {
  if (!app || !isDeletableStatus(app.status)) return false;
  if (isSharedTesting) return Boolean(user?.uid);
  if (!canUserAccessProduction(user, false)) return false;
  return user.role === 'admin' || app.createdBy === user.uid;
}

export function canUserPerformAdminReview(user, isSharedTesting) {
  if (isSharedTesting) {
    // Allowed only against isolated itfd_demo_* collections during demo testing.
    // Anonymous users never receive an 'admin' role.
    return Boolean(user?.uid);
  }
  return Boolean(
    user?.uid &&
      !user?.isAnonymous &&
      user?.active === true &&
      user?.role === 'admin'
  );
}

export function canUserRecordRamis(user, isSharedTesting) {
  if (isSharedTesting) return Boolean(user?.uid);
  return canUserAccessProduction(user, false);
}
