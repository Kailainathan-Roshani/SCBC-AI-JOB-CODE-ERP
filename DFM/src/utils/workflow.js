import { DFM_STATUS, ROLES } from '../constants/dfmConstants.js';

export const VALID_TRANSITIONS = Object.freeze({
  [DFM_STATUS.DRAFT]: Object.freeze([DFM_STATUS.PENDING_REVIEW]),
  [DFM_STATUS.PENDING_REVIEW]: Object.freeze([
    DFM_STATUS.CORRECTION_REQUIRED,
    DFM_STATUS.VERIFIED,
  ]),
  [DFM_STATUS.CORRECTION_REQUIRED]: Object.freeze([DFM_STATUS.PENDING_REVIEW]),
  [DFM_STATUS.VERIFIED]: Object.freeze([DFM_STATUS.COMPLETED]),
  [DFM_STATUS.COMPLETED]: Object.freeze([]),
});

export function isValidTransition(fromStatus, toStatus) {
  const allowed = VALID_TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

export function isAuthorizedUser(user) {
  return Boolean(
    user &&
      user.uid &&
      (user.role === ROLES.STAFF || user.role === ROLES.ADMIN) &&
      user.active !== false
  );
}

export function isRecordOwner(record, user) {
  return Boolean(record && user && user.uid && record.createdBy === user.uid);
}

export function canCreateRecord(user) {
  return isAuthorizedUser(user) && user.role === ROLES.STAFF;
}

export function canViewRecord(record, user) {
  if (!isAuthorizedUser(user) || !record) return false;
  if (user.role === ROLES.ADMIN) return true;
  return isRecordOwner(record, user);
}

export function canEditRecord(record, user) {
  if (!isAuthorizedUser(user) || !record) return false;
  if (user.role !== ROLES.STAFF) return false;
  if (!isRecordOwner(record, user)) return false;
  return (
    record.status === DFM_STATUS.DRAFT ||
    record.status === DFM_STATUS.CORRECTION_REQUIRED
  );
}

export function canDeleteDraft(record, user) {
  if (!isAuthorizedUser(user) || !record) return false;
  return (
    user.role === ROLES.STAFF &&
    isRecordOwner(record, user) &&
    record.status === DFM_STATUS.DRAFT
  );
}

export function canSubmitForReview(record, user) {
  return canEditRecord(record, user) && isValidTransition(record.status, DFM_STATUS.PENDING_REVIEW);
}

export function canAdminReview(record, user) {
  if (!isAuthorizedUser(user) || !record) return false;
  return (
    user.role === ROLES.ADMIN &&
    record.status === DFM_STATUS.PENDING_REVIEW
  );
}

export function canVerifyRecord(record, user) {
  return canAdminReview(record, user) && isValidTransition(record.status, DFM_STATUS.VERIFIED);
}

export function canRequestCorrection(record, user) {
  return (
    canAdminReview(record, user) &&
    isValidTransition(record.status, DFM_STATUS.CORRECTION_REQUIRED)
  );
}

export function canCompleteRecord(record, user) {
  if (!isAuthorizedUser(user) || !record) return false;
  return (
    user.role === ROLES.STAFF &&
    isRecordOwner(record, user) &&
    record.status === DFM_STATUS.VERIFIED &&
    isValidTransition(record.status, DFM_STATUS.COMPLETED)
  );
}

export function canModifyDocuments(record, user) {
  return canEditRecord(record, user);
}

export function validateCorrectionRemarks(remarks) {
  const cleaned = String(remarks || '').trim();
  if (!cleaned) {
    return { valid: false, error: 'Correction remarks are mandatory when requesting corrections.' };
  }
  if (cleaned.length < 5) {
    return { valid: false, error: 'Enter clear correction instructions (at least 5 characters).' };
  }
  return { valid: true, value: cleaned, error: null };
}

export function isRecordLocked(record) {
  return record?.status === DFM_STATUS.COMPLETED;
}

export function getStatusCssClass(status) {
  switch (status) {
    case DFM_STATUS.DRAFT:
      return 'scbc-badge-draft';
    case DFM_STATUS.PENDING_REVIEW:
      return 'scbc-badge-pending';
    case DFM_STATUS.CORRECTION_REQUIRED:
      return 'scbc-badge-correction';
    case DFM_STATUS.VERIFIED:
      return 'scbc-badge-verified';
    case DFM_STATUS.COMPLETED:
      return 'scbc-badge-completed';
    default:
      return 'scbc-badge-draft';
  }
}

export function computeDashboardKpis(records = []) {
  const kpis = {
    total: 0,
    draft: 0,
    pendingReview: 0,
    correctionRequired: 0,
    verified: 0,
    completed: 0,
  };

  for (const rec of Array.isArray(records) ? records : []) {
    kpis.total += 1;
    switch (rec?.status) {
      case DFM_STATUS.DRAFT:
        kpis.draft += 1;
        break;
      case DFM_STATUS.PENDING_REVIEW:
        kpis.pendingReview += 1;
        break;
      case DFM_STATUS.CORRECTION_REQUIRED:
        kpis.correctionRequired += 1;
        break;
      case DFM_STATUS.VERIFIED:
        kpis.verified += 1;
        break;
      case DFM_STATUS.COMPLETED:
        kpis.completed += 1;
        break;
      default:
        break;
    }
  }
  return kpis;
}

export function filterDfmRecords(records = [], filters = {}) {
  const search = String(filters.search || '').trim().toLowerCase();
  const status = String(filters.status || '').trim();
  const dateFrom = String(filters.dateFrom || '').trim();
  const dateTo = String(filters.dateTo || '').trim();

  return (Array.isArray(records) ? records : []).filter((rec) => {
    if (status && status !== 'ALL' && rec.status !== status) {
      return false;
    }

    if (dateFrom && (!rec.monitoringEndDate || rec.monitoringEndDate < dateFrom)) {
      return false;
    }
    if (dateTo && (!rec.monitoringStartDate || rec.monitoringStartDate > dateTo)) {
      return false;
    }

    if (!search) return true;

    const searchable = [
      rec.referenceNumber,
      rec.clientName,
      rec.brPvNumber,
      rec.tinNumber,
    ];
    return searchable.some((val) => String(val || '').toLowerCase().includes(search));
  });
}
