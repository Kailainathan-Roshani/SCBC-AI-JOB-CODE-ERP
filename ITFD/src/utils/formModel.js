import {
  DOCUMENT_AVAILABILITY,
  ITFD_DOCUMENT_CATEGORIES,
} from '../constants/documents';
import {
  APPLICATION_STATUS,
  IDENTIFICATION_TYPE,
  PAYMENT_STATUS,
} from '../constants/statuses';
import { toSafeNumber } from './normalizers';

export function createInitialDocumentsState() {
  const docs = {};
  for (const cat of ITFD_DOCUMENT_CATEGORIES) {
    docs[cat.key] = {
      availabilityStatus: DOCUMENT_AVAILABILITY.PENDING,
      referenceNote: '',
      file: null,
    };
  }
  return docs;
}

export function createInitialApplicationForm() {
  return {
    // Step 1 — Director Personal Details
    directorFullName: '',
    identificationType: IDENTIFICATION_TYPE.NIC,
    nicNumber: '',
    passportNumber: '',
    personalTin: '',
    contactNumber: '',
    residentialAddress: '',

    // Step 2 — Linked Company Details
    companyName: '',
    pvRegistrationNumber: '',
    companyAddress: '',
    directorAppointmentDate: '',

    // Step 3 — Director Income Details
    assessmentYear: '',
    directorFees: '',
    salaryFromCompany: '',
    dividendIncome: '',
    otherPersonalIncome: '',

    // Step 4 — Supporting Documents
    documents: createInitialDocumentsState(),

    // Step 5 — Fee & Payment Details (all fees manually entered)
    governmentFee: '',
    serviceFee: '',
    paidAmount: '',
    paymentStatus: PAYMENT_STATUS.UNPAID,
    paymentDate: '',
    receiptNumber: '',
  };
}

export function hydrateFormFromApplication(app) {
  const base = createInitialApplicationForm();
  if (!app) return base;

  const docs = createInitialDocumentsState();
  for (const cat of ITFD_DOCUMENT_CATEGORIES) {
    const existingDoc = app.documents?.[cat.key];
    if (existingDoc) {
      docs[cat.key] = {
        availabilityStatus:
          existingDoc.availabilityStatus || DOCUMENT_AVAILABILITY.PENDING,
        referenceNote: existingDoc.referenceNote || '',
        file: existingDoc.file || null,
      };
    }
  }

  return {
    ...base,
    directorFullName: app.directorFullName ?? '',
    identificationType: app.identificationType ?? IDENTIFICATION_TYPE.NIC,
    nicNumber: app.nicNumber ?? '',
    passportNumber: app.passportNumber ?? '',
    personalTin: app.personalTin ?? '',
    contactNumber: app.contactNumber ?? '',
    residentialAddress: app.residentialAddress ?? '',
    companyName: app.companyName ?? '',
    pvRegistrationNumber: app.pvRegistrationNumber ?? '',
    companyAddress: app.companyAddress ?? '',
    directorAppointmentDate: app.directorAppointmentDate ?? '',
    assessmentYear: app.assessmentYear ?? '',
    directorFees:
      app.directorFees !== undefined && app.directorFees !== null
        ? String(app.directorFees)
        : '',
    salaryFromCompany:
      app.salaryFromCompany !== undefined && app.salaryFromCompany !== null
        ? String(app.salaryFromCompany)
        : '',
    dividendIncome:
      app.dividendIncome !== undefined && app.dividendIncome !== null
        ? String(app.dividendIncome)
        : '',
    otherPersonalIncome:
      app.otherPersonalIncome !== undefined && app.otherPersonalIncome !== null
        ? String(app.otherPersonalIncome)
        : '',
    documents: docs,
    governmentFee:
      app.governmentFee !== undefined && app.governmentFee !== null
        ? String(app.governmentFee)
        : '',
    serviceFee:
      app.serviceFee !== undefined && app.serviceFee !== null
        ? String(app.serviceFee)
        : '',
    paidAmount:
      app.paidAmount !== undefined && app.paidAmount !== null
        ? String(app.paidAmount)
        : '',
    paymentStatus: app.paymentStatus ?? PAYMENT_STATUS.UNPAID,
    paymentDate: app.paymentDate ?? '',
    receiptNumber: app.receiptNumber ?? '',
    status: app.status ?? APPLICATION_STATUS.DRAFT,
  };
}

export function calculateIncomeTotals(form) {
  const directorFees = toSafeNumber(form?.directorFees);
  const salaryFromCompany = toSafeNumber(form?.salaryFromCompany);
  const dividendIncome = toSafeNumber(form?.dividendIncome);
  const otherPersonalIncome = toSafeNumber(form?.otherPersonalIncome);
  const totalDeclaredIncome =
    directorFees + salaryFromCompany + dividendIncome + otherPersonalIncome;

  return {
    directorFees,
    salaryFromCompany,
    dividendIncome,
    otherPersonalIncome,
    totalDeclaredIncome,
  };
}

export function calculateFeeTotals(form) {
  const governmentFee = toSafeNumber(form?.governmentFee);
  const serviceFee = toSafeNumber(form?.serviceFee);
  const totalFee = governmentFee + serviceFee;
  const paidAmount = toSafeNumber(form?.paidAmount);
  const balanceDue = Math.max(0, totalFee - paidAmount);

  return {
    governmentFee,
    serviceFee,
    totalFee,
    paidAmount,
    balanceDue,
  };
}
