import {
  CTR_DOCUMENT_STATUS,
  CTR_PAYMENT_STATUS,
  CTR_STATUS,
  CTR_SUBMISSION_MODE,
  CTR_TAX_YEAR_MONTHS,
} from '../constants';
import { computeDocumentSummary } from './documents';
import { calculateCtrFees } from './fees';

export function createEmptyDirector(index = 0) {
  return {
    id: `dir_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`,
    fullName: '',
    nicOrPassport: '',
    designation: 'Director',
    residentialAddress: '',
    phone: '',
    email: '',
    individualTin: '',
  };
}

export function createEmptyApplication() {
  const initialDirectors = [createEmptyDirector(0)];
  const initialFees = calculateCtrFees({
    entityType: 'private_limited',
    directorCount: initialDirectors.length,
    expeditedProcessing: false,
    discount: 0,
  });

  return {
    id: null,
    referenceNumber: '',
    status: CTR_STATUS.DRAFT,
    submissionMode: CTR_SUBMISSION_MODE.STANDARD,
    company: {
      name: '',
      registrationNumber: '',
      entityType: 'private_limited',
      incorporationDate: '',
      businessNature: '',
      accountingYearEnd: CTR_TAX_YEAR_MONTHS[0],
      taxCommencementDate: '',
      registeredAddress: '',
      district: '',
      email: '',
      phone: '',
      contactPersonName: '',
      contactPersonDesignation: '',
    },
    directors: initialDirectors,
    documents: {},
    documentSummary: computeDocumentSummary({}),
    fees: {
      ...initialFees,
    },
    payment: {
      status: CTR_PAYMENT_STATUS.UNPAID,
      method: 'bank_transfer',
      amountPaid: 0,
      balanceDue: initialFees.totalFee,
      receiptNumber: '',
      paymentDate: '',
      notes: '',
      updatedAt: null,
    },
    adminReview: {
      decision: null,
      remarks: '',
      reviewedAt: null,
      reviewedByRole: null,
      reviewedByName: null,
    },
    ramisTracking: {
      ramisReference: '',
      submittedDate: '',
      irdOffice: '',
      officerNotes: '',
      recordedAt: null,
    },
    corporateTin: {
      tinNumber: '',
      issuedDate: '',
      taxTypeEffectiveDate: '',
      certificateNotes: '',
      recordedAt: null,
    },
    completion: {
      completedAt: null,
      completionNotes: '',
    },
    createdByUid: '',
    createdByRole: 'staff',
    createdAt: null,
    updatedAt: null,
    submittedAt: null,
  };
}

export function syncComputedApplicationFields(record) {
  const base = createEmptyApplication();
  const merged = {
    ...base,
    ...(record || {}),
    company: {
      ...base.company,
      ...(record?.company || {}),
    },
    directors:
      Array.isArray(record?.directors) && record.directors.length > 0
        ? record.directors.map((d, idx) => ({
            ...createEmptyDirector(idx),
            ...d,
          }))
        : base.directors,
    documents: record?.documents && typeof record.documents === 'object' ? { ...record.documents } : {},
    payment: {
      ...base.payment,
      ...(record?.payment || {}),
    },
    adminReview: {
      ...base.adminReview,
      ...(record?.adminReview || {}),
    },
    ramisTracking: {
      ...base.ramisTracking,
      ...(record?.ramisTracking || {}),
    },
    corporateTin: {
      ...base.corporateTin,
      ...(record?.corporateTin || {}),
    },
    completion: {
      ...base.completion,
      ...(record?.completion || {}),
    },
  };

  const calculatedFees = calculateCtrFees({
    entityType: merged.company.entityType,
    directorCount: merged.directors.length,
    expeditedProcessing: Boolean(record?.fees?.expeditedProcessing),
    discount: Number(record?.fees?.discount || 0),
  });

  const documentSummary = computeDocumentSummary(merged.documents);

  const amountPaid = Math.max(0, Number(merged.payment.amountPaid) || 0);
  const totalFee = calculatedFees.totalFee;
  const balanceDue = Math.max(0, totalFee - amountPaid);

  let derivedPaymentStatus = merged.payment.status || CTR_PAYMENT_STATUS.UNPAID;
  if (amountPaid <= 0) {
    derivedPaymentStatus = CTR_PAYMENT_STATUS.UNPAID;
  } else if (amountPaid >= totalFee && totalFee > 0) {
    derivedPaymentStatus = CTR_PAYMENT_STATUS.PAID;
  } else if (amountPaid > 0 && amountPaid < totalFee) {
    derivedPaymentStatus = CTR_PAYMENT_STATUS.PARTIAL;
  }

  return {
    ...merged,
    documentSummary: documentSummary || {
      status: CTR_DOCUMENT_STATUS.PENDING,
      requiredCount: 4,
      uploadedRequiredCount: 0,
      missingRequiredCount: 4,
      uploadedOptionalCount: 0,
      totalUploadedCount: 0,
      missingKeys: [],
    },
    fees: calculatedFees,
    payment: {
      ...merged.payment,
      amountPaid,
      balanceDue,
      status: derivedPaymentStatus,
    },
  };
}
