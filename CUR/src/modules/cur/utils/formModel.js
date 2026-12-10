import { DOC_KEYS } from '../constants.js';
import { calcTotal, hasFeeInput, toNumber } from './fees.js';

export const emptyProprietorDirector = () => ({
  fullName: '',
  nicPassport: '',
  designation: '',
  residentialAddress: '',
  contactNumber: '',
});

export function emptyDocuments() {
  return Object.fromEntries(DOC_KEYS.map((key) => [key, []]));
}

// Every new form starts completely empty with zero hardcoded fees or preloaded records.
export function emptyForm() {
  return {
    applicantDetails: {
      applicantType: '',
      businessName: '',
      brPvNumber: '',
      registeredAddress: '',
      district: '',
      contactNumber: '',
      email: '',
      registrationType: '',
      natureOfGoods: '',
    },
    proprietorsDirectors: [emptyProprietorDirector()],
    taxBankDetails: {
      tinNumber: '',
      vatNumber: '',
      bankName: '',
      branchName: '',
      accountNumber: '',
      accountType: '',
    },
    documents: emptyDocuments(),
    fees: {
      governmentFee: '',
      serviceFee: '',
      total: 0,
    },
    payment: {
      status: 'Unpaid',
      date: '',
      receiptNo: '',
    },
  };
}

// Merge persisted Firestore data safely over empty defaults.
export function toFormState(app) {
  const base = emptyForm();
  if (!app) return base;

  const docs = emptyDocuments();
  for (const key of DOC_KEYS) {
    const items = app.documents?.[key];
    docs[key] = Array.isArray(items) ? items : [];
  }

  const directors =
    Array.isArray(app.proprietorsDirectors) && app.proprietorsDirectors.length
      ? app.proprietorsDirectors.map((row) => ({ ...emptyProprietorDirector(), ...row }))
      : [emptyProprietorDirector()];

  const govFee = hasFeeInput(app.fees?.governmentFee) ? app.fees.governmentFee : '';
  const svcFee = hasFeeInput(app.fees?.serviceFee) ? app.fees.serviceFee : '';

  return {
    applicantDetails: { ...base.applicantDetails, ...app.applicantDetails },
    proprietorsDirectors: directors,
    taxBankDetails: { ...base.taxBankDetails, ...app.taxBankDetails },
    documents: docs,
    fees: {
      governmentFee: govFee,
      serviceFee: svcFee,
      total: calcTotal(govFee, svcFee),
    },
    payment: { ...base.payment, ...app.payment },
  };
}

// Extract only form-editable application fields (matches firestore.rules allowed keys).
export function toPayload(form) {
  const applicantDetails = {
    ...form.applicantDetails,
    brPvNumber: String(form.applicantDetails?.brPvNumber ?? '').trim().toUpperCase(),
  };

  const taxBankDetails = {
    ...form.taxBankDetails,
    tinNumber: String(form.taxBankDetails?.tinNumber ?? '').trim().toUpperCase(),
    vatNumber: String(form.taxBankDetails?.vatNumber ?? '').trim().toUpperCase(),
  };

  const govFee = hasFeeInput(form.fees?.governmentFee) ? toNumber(form.fees.governmentFee) : 0;
  const svcFee = hasFeeInput(form.fees?.serviceFee) ? toNumber(form.fees.serviceFee) : 0;
  const fees = {
    governmentFee: govFee,
    serviceFee: svcFee,
    total: calcTotal(govFee, svcFee),
  };

  const docs = emptyDocuments();
  for (const key of DOC_KEYS) {
    const list = form.documents?.[key];
    docs[key] = Array.isArray(list) ? list : [];
  }

  return {
    applicantDetails,
    proprietorsDirectors: (form.proprietorsDirectors || []).map((row) => ({
      ...emptyProprietorDirector(),
      ...row,
    })),
    taxBankDetails,
    documents: docs,
    fees,
    payment: {
      status: form.payment?.status || 'Unpaid',
      date: form.payment?.date || '',
      receiptNo: form.payment?.receiptNo || '',
    },
  };
}
