import {
  CATEGORY_LIST,
  TAXPAYER_CATEGORIES,
  createEmptyIncomeDetails,
} from '../constants/categories';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  createEmptySupportingDocuments,
} from '../constants/documents';
import { APPLICATION_STATUSES, STATUS_LIST } from '../constants/statuses';
import { formatIsoDateInput, normalizeNic } from './formatters';

export function getDefaultAssessmentYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  // Sri Lanka tax assessment year runs April 1 to March 31
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}/${startYear + 1}`;
}

export function createEmptyApplicationData() {
  return {
    referenceNumber: '',
    status: APPLICATION_STATUSES.DRAFT,
    fullName: '',
    nic: '',
    phone: '',
    secondaryPhone: '',
    email: '',
    address: '',
    tinNumber: '',
    assessmentYear: getDefaultAssessmentYear(),
    clientNotes: '',
    taxpayerCategory: '',
    incomeDetails: createEmptyIncomeDetails(),
    supportingDocuments: createEmptySupportingDocuments(),
    payment: {
      feeAmount: '',
      paymentStatus: 'Unpaid',
      paidAmount: '',
      paymentMethod: 'N/A',
      receiptNumber: '',
      paymentDate: '',
      paymentNotes: '',
    },
    reviewInfo: {
      verifiedClientInfo: false,
      verifiedDocuments: false,
      reviewNotes: '',
      correctionRemarks: '',
      reviewedBy: null,
      reviewedAt: null,
    },
    ramisTracking: {
      ramisReferenceNumber: '',
      submissionDate: '',
      submissionNotes: '',
      submittedBy: null,
      submittedAt: null,
      completionDate: '',
      completionDetails: '',
      completedBy: null,
      completedAt: null,
    },
    reviewHistory: [],
  };
}

/**
 * Normalizes existing Firestore documents safely without dropping or mutating
 * legacy/existing field variants found in scbc-itfc.
 */
export function normalizeApplicationDoc(id, raw = {}) {
  const empty = createEmptyApplicationData();
  const rawIncome = raw.incomeDetails || {};

  const normalizedIncome = {
    ...empty.incomeDetails,
    ...rawIncome,
    employmentIncome:
      rawIncome.employmentIncome ?? raw.employmentIncome ?? '',
    annualSalary: rawIncome.annualSalary ?? raw.annualSalary ?? '',
    apitPayeDetails:
      rawIncome.apitPayeDetails ?? raw.apitPayeDetails ?? raw.apitDetails ?? '',
    monthlyPensionAmount:
      rawIncome.monthlyPensionAmount ?? raw.monthlyPensionAmount ?? '',
    annualPensionAmount:
      rawIncome.annualPensionAmount ?? raw.annualPensionAmount ?? '',
    fixedDepositInterest:
      rawIncome.fixedDepositInterest ?? raw.fixedDepositInterest ?? '',
    savingsBankInterest:
      rawIncome.savingsBankInterest ?? raw.savingsBankInterest ?? '',
    zeroIncomeDeclaration: Boolean(
      rawIncome.zeroIncomeDeclaration ?? raw.zeroIncomeDeclaration ?? false
    ),
    belowThresholdIncomeDetails:
      rawIncome.belowThresholdIncomeDetails ??
      raw.belowThresholdIncomeDetails ??
      '',
  };

  const rawDocs = raw.supportingDocuments || raw.documents || {};
  const normalizedDocs = createEmptySupportingDocuments();
  for (const item of DOCUMENT_CHECKLIST_ITEMS) {
    const existing = rawDocs[item.key];
    if (typeof existing === 'boolean') {
      normalizedDocs[item.key] = {
        ...normalizedDocs[item.key],
        checked: existing,
        status: existing ? 'Provided' : 'Not Provided',
      };
    } else if (existing && typeof existing === 'object') {
      const checked = Boolean(existing.checked ?? existing.provided ?? false);
      normalizedDocs[item.key] = {
        ...normalizedDocs[item.key],
        ...existing,
        checked,
        status:
          existing.status || (checked ? 'Provided' : 'Not Provided'),
        referenceNote: existing.referenceNote || existing.note || '',
        verifiedByAdmin: Boolean(existing.verifiedByAdmin ?? false),
        adminNote: existing.adminNote || '',
      };
    }
  }

  const rawPayment = raw.payment || {};
  const normalizedPayment = {
    ...empty.payment,
    ...rawPayment,
    feeAmount: rawPayment.feeAmount ?? raw.feeAmount ?? '',
    paymentStatus: rawPayment.paymentStatus || raw.paymentStatus || 'Unpaid',
    paidAmount: rawPayment.paidAmount ?? raw.paidAmount ?? '',
    paymentMethod: rawPayment.paymentMethod || raw.paymentMethod || 'N/A',
    receiptNumber: rawPayment.receiptNumber || raw.receiptNumber || '',
    paymentDate: formatIsoDateInput(rawPayment.paymentDate || raw.paymentDate) || (rawPayment.paymentDate || ''),
    paymentNotes: rawPayment.paymentNotes || raw.paymentNotes || '',
  };

  const rawReview = raw.reviewInfo || {};
  const normalizedReview = {
    ...empty.reviewInfo,
    ...rawReview,
    verifiedClientInfo: Boolean(
      rawReview.verifiedClientInfo ?? raw.verifiedClientInfo ?? false
    ),
    verifiedDocuments: Boolean(
      rawReview.verifiedDocuments ?? raw.verifiedDocuments ?? false
    ),
    reviewNotes: rawReview.reviewNotes || raw.reviewNotes || '',
    correctionRemarks:
      rawReview.correctionRemarks || raw.correctionRemarks || '',
    reviewedBy: rawReview.reviewedBy || raw.reviewedBy || null,
    reviewedAt: rawReview.reviewedAt || raw.reviewedAt || null,
  };

  const rawRamis = raw.ramisTracking || {};
  const normalizedRamis = {
    ...empty.ramisTracking,
    ...rawRamis,
    ramisReferenceNumber:
      rawRamis.ramisReferenceNumber || raw.ramisReferenceNumber || '',
    submissionDate:
      rawRamis.submissionDate || raw.ramisSubmissionDate || '',
    submissionNotes:
      rawRamis.submissionNotes || raw.ramisSubmissionNotes || '',
    submittedBy: rawRamis.submittedBy || raw.ramisSubmittedBy || null,
    submittedAt: rawRamis.submittedAt || raw.ramisSubmittedAt || null,
    completionDate: rawRamis.completionDate || raw.completionDate || '',
    completionDetails:
      rawRamis.completionDetails || raw.completionDetails || '',
    completedBy: rawRamis.completedBy || raw.completedBy || null,
    completedAt: rawRamis.completedAt || raw.completedAt || null,
  };

  const status = STATUS_LIST.includes(raw.status)
    ? raw.status
    : APPLICATION_STATUSES.DRAFT;

  const taxpayerCategory = CATEGORY_LIST.includes(raw.taxpayerCategory)
    ? raw.taxpayerCategory
    : raw.category && CATEGORY_LIST.includes(raw.category)
      ? raw.category
      : '';

  return {
    ...raw,
    id,
    referenceNumber: raw.referenceNumber || raw.refNo || id,
    status,
    fullName: raw.fullName || raw.clientName || '',
    nic: normalizeNic(raw.nic || raw.nicNumber || ''),
    phone: raw.phone || raw.contactNumber || raw.mobile || '',
    secondaryPhone: raw.secondaryPhone || '',
    email: raw.email || '',
    address: raw.address || '',
    tinNumber: raw.tinNumber || raw.tin || '',
    assessmentYear: raw.assessmentYear || getDefaultAssessmentYear(),
    clientNotes: raw.clientNotes || raw.notes || '',
    taxpayerCategory,
    incomeDetails: normalizedIncome,
    supportingDocuments: normalizedDocs,
    payment: normalizedPayment,
    reviewInfo: normalizedReview,
    ramisTracking: normalizedRamis,
    reviewHistory: Array.isArray(raw.reviewHistory)
      ? raw.reviewHistory
      : Array.isArray(raw.history)
        ? raw.history
        : [],
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    submittedAt: raw.submittedAt || null,
    createdBy: raw.createdBy || null,
    updatedBy: raw.updatedBy || null,
  };
}

export function buildIncomePayloadForCategory(category, incomeDetails = {}) {
  const toNum = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v));

  switch (category) {
    case TAXPAYER_CATEGORIES.GOVERNMENT_STAFF:
      return {
        employmentIncome: toNum(incomeDetails.employmentIncome),
        annualSalary: toNum(incomeDetails.annualSalary),
        apitPayeDetails: String(incomeDetails.apitPayeDetails || '').trim(),
      };
    case TAXPAYER_CATEGORIES.PENSIONER:
      return {
        monthlyPensionAmount: toNum(incomeDetails.monthlyPensionAmount),
        annualPensionAmount: toNum(incomeDetails.annualPensionAmount),
      };
    case TAXPAYER_CATEGORIES.SENIOR_CITIZEN:
      return {
        fixedDepositInterest: toNum(incomeDetails.fixedDepositInterest),
        savingsBankInterest: toNum(incomeDetails.savingsBankInterest),
      };
    case TAXPAYER_CATEGORIES.NIL_TAX_PAYER:
      return {
        zeroIncomeDeclaration: Boolean(incomeDetails.zeroIncomeDeclaration),
        belowThresholdIncomeDetails: String(
          incomeDetails.belowThresholdIncomeDetails || ''
        ).trim(),
      };
    default:
      return {};
  }
}
