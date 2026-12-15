import { ITFB_STATUS } from '../constants/statuses.js';
import { createInitialChecklist } from '../constants/checklist.js';
import { createInitialPayment } from '../constants/categories.js';
import { isWithinDateRange, toDate } from './dateUtils.js';

/**
 * Normalizes an `itfb_applications` Firestore document into a consistent shape
 * while tolerating legacy field names from existing records.
 */
export function normalizeApplication(idOrSnapshot, optionalData) {
  const isSnapshot =
    idOrSnapshot &&
    typeof idOrSnapshot === 'object' &&
    typeof idOrSnapshot.data === 'function';

  const id = isSnapshot ? idOrSnapshot.id : idOrSnapshot;
  const data = (isSnapshot ? idOrSnapshot.data() : optionalData) || {};

  const ownerObj = typeof data.owner === 'object' && data.owner ? data.owner : {};
  const businessObj =
    typeof data.business === 'object' && data.business ? data.business : {};
  const checklistObj =
    data.documentChecklist || data.supportingDocuments || data.checklist || {};
  const baseChecklist = createInitialChecklist();

  const normalizeChecklistItem = (key) => {
    const rawItem = checklistObj[key];
    if (typeof rawItem === 'boolean') {
      return {
        ...baseChecklist[key],
        provided: rawItem,
      };
    }
    if (rawItem && typeof rawItem === 'object') {
      return {
        ...baseChecklist[key],
        ...rawItem,
        provided: Boolean(
          rawItem.provided ?? rawItem.checked ?? rawItem.submitted ?? rawItem.status
        ),
        adminVerified: Boolean(rawItem.adminVerified ?? rawItem.verified),
        documentReference: rawItem.documentReference || rawItem.reference || '',
        remarks: rawItem.remarks || rawItem.note || '',
      };
    }
    return baseChecklist[key];
  };

  const basePayment = createInitialPayment();
  const rawPayment = data.payment && typeof data.payment === 'object' ? data.payment : {};

  const reviewObj =
    data.reviewInfo && typeof data.reviewInfo === 'object'
      ? data.reviewInfo
      : data.review && typeof data.review === 'object'
        ? data.review
        : {};

  const ramisObj =
    data.ramisInfo && typeof data.ramisInfo === 'object'
      ? data.ramisInfo
      : data.ramis && typeof data.ramis === 'object'
        ? data.ramis
        : {};

  const referenceNumber =
    data.referenceNumber ||
    data.refNo ||
    data.applicationNumber ||
    data.applicationRef ||
    id;

  const ownerFullName =
    data.ownerFullName ||
    data.ownerName ||
    ownerObj.fullName ||
    ownerObj.name ||
    data.applicantName ||
    '';

  const ownerNic =
    data.ownerNic ||
    data.nic ||
    data.nicNumber ||
    ownerObj.nic ||
    ownerObj.nicNumber ||
    '';

  const businessName =
    data.businessName ||
    businessObj.name ||
    businessObj.businessName ||
    data.tradeName ||
    '';

  const businessCategory =
    data.businessCategory ||
    data.category ||
    businessObj.category ||
    businessObj.type ||
    '';

  const dsRegistrationNumber =
    data.dsRegistrationNumber ||
    data.dsRegNo ||
    data.dsNumber ||
    businessObj.dsRegistrationNumber ||
    businessObj.dsRegNo ||
    '';

  return {
    id,
    referenceNumber,
    status: data.status || ITFB_STATUS.DRAFT,
    businessCategory,

    // Owner fields
    ownerFullName,
    ownerNic,
    ownerNicDetails:
      data.ownerNicDetails || data.nicDetails || ownerObj.nicDetails || '',
    ownerPhone:
      data.ownerPhone ||
      data.ownerContact ||
      data.contactNumber ||
      ownerObj.phone ||
      '',
    ownerEmail: data.ownerEmail || ownerObj.email || '',
    ownerAddress: data.ownerAddress || ownerObj.address || '',

    // Business fields
    businessName,
    dsRegistrationNumber,
    dsDivision: data.dsDivision || businessObj.dsDivision || '',
    businessAddress: data.businessAddress || businessObj.address || '',
    commencementDate:
      data.commencementDate ||
      data.businessStartDate ||
      businessObj.commencementDate ||
      '',
    businessNature:
      data.businessNature ||
      data.principalActivity ||
      businessObj.nature ||
      '',
    businessContact: data.businessContact || businessObj.contact || '',
    businessEmail: data.businessEmail || businessObj.email || '',

    // Supporting checklist (no Storage uploads)
    documentChecklist: {
      ownerNicCopy: normalizeChecklistItem('ownerNicCopy'),
      dsRegistrationCertificate: normalizeChecklistItem('dsRegistrationCertificate'),
    },
    supportingNotes: data.supportingNotes || data.additionalNotes || '',

    // Payment
    payment: {
      ...basePayment,
      ...rawPayment,
      applicable: Boolean(rawPayment.applicable),
      status: rawPayment.status || (rawPayment.applicable ? 'Pending' : 'Not Required'),
      amount:
        rawPayment.amount !== undefined && rawPayment.amount !== null
          ? rawPayment.amount
          : '',
    },

    // Review & Correction
    correctionRemarks:
      data.correctionRemarks ||
      reviewObj.correctionRemarks ||
      data.returnRemarks ||
      '',
    resubmissionNotes: data.resubmissionNotes || '',
    reviewInfo: {
      decision: reviewObj.decision || '',
      verificationNotes: reviewObj.verificationNotes || '',
      correctionRemarks:
        reviewObj.correctionRemarks || data.correctionRemarks || '',
      reviewedAt: reviewObj.reviewedAt || data.verifiedAt || null,
      reviewedBy: reviewObj.reviewedBy || data.verifiedBy || null,
      returnedAt: reviewObj.returnedAt || null,
      returnedBy: reviewObj.returnedBy || null,
      approvedForRamisAt: reviewObj.approvedForRamisAt || null,
      approvedForRamisBy: reviewObj.approvedForRamisBy || null,
    },

    // RAMIS
    ramisInfo: {
      ramisReferenceNumber:
        ramisObj.ramisReferenceNumber ||
        ramisObj.referenceNumber ||
        ramisObj.ackNumber ||
        '',
      tinNumber: ramisObj.tinNumber || data.tinNumber || '',
      submittedToRamisAt:
        ramisObj.submittedToRamisAt || data.ramisSubmittedAt || null,
      submittedToRamisBy:
        ramisObj.submittedToRamisBy || data.ramisSubmittedBy || null,
      ramisRemarks: ramisObj.ramisRemarks || '',
      completedAt: ramisObj.completedAt || data.completedAt || null,
      completedBy: ramisObj.completedBy || data.completedBy || null,
      completionNotes: ramisObj.completionNotes || '',
    },

    // Metadata
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || data.createdAt || null,
    submittedAt: data.submittedAt || null,
    resubmittedAt: data.resubmittedAt || null,
    createdBy: data.createdBy || null,
    updatedBy: data.updatedBy || null,

    raw: data,
  };
}

export function normalizeActivity(id, data = {}) {
  return {
    id,
    applicationId: data.applicationId || '',
    referenceNumber: data.referenceNumber || data.refNo || '',
    action: data.action || data.event || 'UPDATED',
    summary: data.summary || data.description || data.message || data.action || '',
    fromStatus: data.fromStatus || null,
    toStatus: data.toStatus || null,
    remarks: data.remarks || '',
    actor: data.actor || data.performedBy || null,
    createdAt: data.createdAt || data.timestamp || null,
    source: data.source || 'itfb_activity',
    raw: data,
  };
}

export function computeDashboardMetrics(applications = []) {
  const counts = {
    total: applications.length,
    draft: 0,
    pendingVerification: 0,
    correctionRequired: 0,
    readyForRamis: 0,
    submittedToRamis: 0,
    completed: 0,
  };

  applications.forEach((app) => {
    switch (app.status) {
      case ITFB_STATUS.DRAFT:
        counts.draft += 1;
        break;
      case ITFB_STATUS.PENDING_VERIFICATION:
        counts.pendingVerification += 1;
        break;
      case ITFB_STATUS.CORRECTION_REQUIRED:
        counts.correctionRequired += 1;
        break;
      case ITFB_STATUS.READY_FOR_RAMIS:
        counts.readyForRamis += 1;
        break;
      case ITFB_STATUS.SUBMITTED_TO_RAMIS:
        counts.submittedToRamis += 1;
        break;
      case ITFB_STATUS.COMPLETED:
        counts.completed += 1;
        break;
      default:
        break;
    }
  });

  return counts;
}

export function filterApplications(applications = [], filters = {}) {
  const search = String(filters.search || '')
    .trim()
    .toLowerCase();
  const status = filters.status || 'ALL';
  const category = filters.category || 'ALL';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';

  return applications.filter((app) => {
    if (status !== 'ALL' && app.status !== status) {
      return false;
    }

    if (category !== 'ALL') {
      const appCat = app.businessCategory || 'Uncategorized';
      if (appCat !== category) return false;
    }

    const filterDateTarget = app.createdAt || app.updatedAt;
    if (!isWithinDateRange(filterDateTarget, dateFrom, dateTo)) {
      return false;
    }

    if (search) {
      const haystack = [
        app.referenceNumber,
        app.ownerFullName,
        app.ownerNic,
        app.businessName,
        app.dsRegistrationNumber,
        app.businessCategory,
        app.ramisInfo?.ramisReferenceNumber,
        app.ramisInfo?.tinNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(search)) {
        return false;
      }
    }

    return true;
  });
}

export function sortByMostRecent(items = [], field = 'updatedAt') {
  return [...items].sort((a, b) => {
    const da = toDate(a[field]) || toDate(a.createdAt) || new Date(0);
    const db = toDate(b[field]) || toDate(b.createdAt) || new Date(0);
    return db.getTime() - da.getTime();
  });
}
