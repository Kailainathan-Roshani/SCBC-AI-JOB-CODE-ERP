import { CATEGORY_LIST, TAXPAYER_CATEGORIES } from '../constants/categories';
import { DOCUMENT_CHECKLIST_ITEMS } from '../constants/documents';
import { PAYMENT_STATUSES } from '../constants/collections';
import { isValidNic, normalizeNic } from './formatters';

function isNonNegativeNumber(val) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return !Number.isNaN(num) && Number.isFinite(num) && num >= 0;
}

export function validateStep1(data) {
  const errors = {};

  if (!String(data.fullName || '').trim()) {
    errors.fullName = 'Full name is required.';
  } else if (String(data.fullName).trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }

  const nic = normalizeNic(data.nic);
  if (!nic) {
    errors.nic = 'NIC number is required.';
  } else if (!isValidNic(nic)) {
    errors.nic = 'Enter a valid Sri Lankan NIC (9 digits + V/X or 12 digits).';
  }

  const phone = String(data.phone || '').trim();
  if (!phone) {
    errors.phone = 'Primary contact number is required.';
  } else if (!/^[+\d\s()-]{7,20}$/.test(phone)) {
    errors.phone = 'Enter a valid contact number.';
  }

  if (
    data.email &&
    String(data.email).trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email).trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (!String(data.address || '').trim()) {
    errors.address = 'Residential address is required.';
  }

  if (!String(data.assessmentYear || '').trim()) {
    errors.assessmentYear = 'Assessment year is required.';
  }

  return errors;
}

export function validateStep2(data) {
  const errors = {};
  const category = data.taxpayerCategory;
  const income = data.incomeDetails || {};

  if (!category || !CATEGORY_LIST.includes(category)) {
    errors.taxpayerCategory = 'Select one of the four taxpayer categories.';
    return errors;
  }

  if (category === TAXPAYER_CATEGORIES.GOVERNMENT_STAFF) {
    if (!isNonNegativeNumber(income.employmentIncome)) {
      errors.employmentIncome = 'Enter a valid non-negative employment income.';
    }
    if (!isNonNegativeNumber(income.annualSalary) || Number(income.annualSalary) <= 0) {
      errors.annualSalary = 'Annual salary must be greater than 0.';
    }
    if (!String(income.apitPayeDetails || '').trim()) {
      errors.apitPayeDetails = 'APIT / PAYE details are required.';
    }
  } else if (category === TAXPAYER_CATEGORIES.PENSIONER) {
    if (
      !isNonNegativeNumber(income.monthlyPensionAmount) ||
      Number(income.monthlyPensionAmount) <= 0
    ) {
      errors.monthlyPensionAmount = 'Monthly pension amount must be greater than 0.';
    }
    if (
      !isNonNegativeNumber(income.annualPensionAmount) ||
      Number(income.annualPensionAmount) <= 0
    ) {
      errors.annualPensionAmount = 'Annual pension amount must be greater than 0.';
    } else if (
      isNonNegativeNumber(income.monthlyPensionAmount) &&
      Number(income.annualPensionAmount) < Number(income.monthlyPensionAmount)
    ) {
      errors.annualPensionAmount =
        'Annual pension amount cannot be less than monthly pension amount.';
    }
  } else if (category === TAXPAYER_CATEGORIES.SENIOR_CITIZEN) {
    if (!isNonNegativeNumber(income.fixedDepositInterest)) {
      errors.fixedDepositInterest = 'Enter a valid non-negative fixed deposit interest.';
    }
    if (!isNonNegativeNumber(income.savingsBankInterest)) {
      errors.savingsBankInterest = 'Enter a valid non-negative savings bank interest.';
    }
  } else if (category === TAXPAYER_CATEGORIES.NIL_TAX_PAYER) {
    if (!income.zeroIncomeDeclaration) {
      errors.zeroIncomeDeclaration =
        'Zero-income declaration confirmation is required for Nil Tax Payer.';
    }
    if (!String(income.belowThresholdIncomeDetails || '').trim()) {
      errors.belowThresholdIncomeDetails =
        'Below-threshold income details are required.';
    }
  }

  return errors;
}

export function validateStep3(data) {
  const errors = {};
  const docs = data.supportingDocuments || {};

  // Ensure all 6 checklist entries exist and NIC copy status is acknowledged
  const hasAnySelection = DOCUMENT_CHECKLIST_ITEMS.some((item) => {
    const entry = docs[item.key];
    return entry && (entry.checked || entry.status === 'Provided' || entry.status === 'Not Applicable');
  });

  if (!hasAnySelection) {
    errors.supportingDocuments =
      'Mark at least one supporting document checklist item (e.g. NIC Copy) before proceeding.';
  } else if (
    docs.nicCopy &&
    docs.nicCopy.status === 'Not Provided' &&
    !docs.nicCopy.checked
  ) {
    errors.nicCopy = 'NIC Copy must be marked Provided or Not Applicable to continue.';
  }

  return errors;
}

export function validateStep4(data) {
  const errors = {};
  const payment = data.payment || {};
  const status = payment.paymentStatus || 'Unpaid';

  if (!PAYMENT_STATUSES.includes(status)) {
    errors.paymentStatus = 'Select a valid payment status.';
  }

  if (
    payment.feeAmount !== '' &&
    payment.feeAmount !== null &&
    payment.feeAmount !== undefined &&
    !isNonNegativeNumber(payment.feeAmount)
  ) {
    errors.feeAmount = 'Fee amount must be 0 or a positive number.';
  }

  if (
    payment.paidAmount !== '' &&
    payment.paidAmount !== null &&
    payment.paidAmount !== undefined &&
    !isNonNegativeNumber(payment.paidAmount)
  ) {
    errors.paidAmount = 'Paid amount must be 0 or a positive number.';
  }

  const fee = Number(payment.feeAmount || 0);
  const paid = Number(payment.paidAmount || 0);

  if (status === 'Paid' || status === 'Partial') {
    if (!isNonNegativeNumber(payment.feeAmount) || fee <= 0) {
      errors.feeAmount = 'Enter a fee amount greater than 0 for Paid or Partial status.';
    }
    if (!isNonNegativeNumber(payment.paidAmount) || paid <= 0) {
      errors.paidAmount = 'Enter a paid amount greater than 0.';
    } else if (fee > 0 && paid > fee) {
      errors.paidAmount = 'Paid amount cannot exceed fee amount.';
    }
    if (status === 'Paid' && fee > 0 && paid < fee) {
      errors.paidAmount = 'For Paid status, paid amount must match the fee amount.';
    }
    if (!String(payment.paymentMethod || '').trim() || payment.paymentMethod === 'N/A') {
      errors.paymentMethod = 'Select the payment method used.';
    }
    if (!String(payment.receiptNumber || '').trim()) {
      errors.receiptNumber = 'Receipt or transaction reference is required.';
    }
    if (!String(payment.paymentDate || '').trim()) {
      errors.paymentDate = 'Payment date is required.';
    }
  }

  if (status === 'Waived' && !String(payment.paymentNotes || '').trim()) {
    errors.paymentNotes = 'Enter waiver reason/notes when payment status is Waived.';
  }

  return errors;
}

export function validateDraftMinimum(data) {
  const errors = {};
  if (!String(data.fullName || '').trim() && !normalizeNic(data.nic)) {
    errors.fullName = 'Enter at least Client Full Name or NIC to save a Draft.';
  }
  if (data.nic && !isValidNic(data.nic)) {
    errors.nic = 'If entered, NIC must be 9 digits + V/X or 12 digits.';
  }
  if (
    data.email &&
    String(data.email).trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email).trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateAllSteps(data) {
  const step1 = validateStep1(data);
  const step2 = validateStep2(data);
  const step3 = validateStep3(data);
  const step4 = validateStep4(data);

  return {
    isValid:
      Object.keys(step1).length === 0 &&
      Object.keys(step2).length === 0 &&
      Object.keys(step3).length === 0 &&
      Object.keys(step4).length === 0,
    byStep: {
      1: step1,
      2: step2,
      3: step3,
      4: step4,
    },
  };
}

export function validateStep(stepNumber, data) {
  switch (stepNumber) {
    case 1:
      return validateStep1(data);
    case 2:
      return validateStep2(data);
    case 3:
      return validateStep3(data);
    case 4:
      return validateStep4(data);
    case 5:
      return validateAllSteps(data).isValid
        ? {}
        : { form: 'Please resolve incomplete fields in previous steps before submitting.' };
    default:
      return {};
  }
}

export function validateRamisSubmission(ramisData) {
  const errors = {};
  if (!String(ramisData.ramisReferenceNumber || '').trim()) {
    errors.ramisReferenceNumber = 'RAMIS reference number is required.';
  }
  if (!String(ramisData.submissionDate || '').trim()) {
    errors.submissionDate = 'RAMIS submission date is required.';
  }
  return errors;
}

export function validateCompletion(completionData) {
  const errors = {};
  if (!String(completionData.completionDate || '').trim()) {
    errors.completionDate = 'Completion date is required.';
  }
  if (!String(completionData.completionDetails || '').trim()) {
    errors.completionDetails = 'Completion details are required.';
  }
  return errors;
}
