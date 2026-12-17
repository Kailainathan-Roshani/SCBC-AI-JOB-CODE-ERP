import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  DOCUMENT_AVAILABILITY,
  ITFD_DOCUMENT_CATEGORIES,
  MAX_DOCUMENT_FILE_SIZE_BYTES,
} from '../constants/documents';
import {
  IDENTIFICATION_TYPE,
  PAYMENT_STATUS,
} from '../constants/statuses';
import { calculateFeeTotals } from './formModel';
import {
  normalizeNic,
  normalizePassport,
  normalizePvNumber,
  normalizeText,
  normalizeTin,
} from './normalizers';

const NIC_OLD_REGEX = /^[0-9]{9}[VX]$/;
const NIC_NEW_REGEX = /^[0-9]{12}$/;
const PASSPORT_REGEX = /^[A-Z0-9]{6,15}$/;
const TIN_REGEX = /^[0-9]{9}$/;

export function isValidNic(value) {
  const normalized = normalizeNic(value);
  return NIC_OLD_REGEX.test(normalized) || NIC_NEW_REGEX.test(normalized);
}

export function isValidPassport(value) {
  const normalized = normalizePassport(value);
  return PASSPORT_REGEX.test(normalized);
}

export function isValidTin(value) {
  const normalized = normalizeTin(value);
  return TIN_REGEX.test(normalized);
}

export function isValidContactNumber(value) {
  const cleaned = normalizeText(value);
  if (!cleaned) return false;
  if (!/^[+0-9()\s-]+$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

export function isValidCalendarDate(dateStr, { allowFuture = false } = {}) {
  const trimmed = normalizeText(dateStr);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return false;
  }
  if (!allowFuture) {
    const now = new Date();
    const todayUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );
    if (parsed.getTime() > todayUtc) {
      return false;
    }
  }
  return true;
}

export function parseNonNegativeAmount(value) {
  if (value === '' || value === null || value === undefined) {
    return { valid: true, value: 0, isEmpty: true };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return { valid: false, value: 0, isEmpty: false };
  }
  return { valid: true, value: num, isEmpty: false };
}

export function validateDocumentFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a file to upload.' };
  }
  const fileName = String(file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_DOCUMENT_EXTENSIONS.some((ext) =>
    fileName.endsWith(ext)
  );
  const hasValidMime =
    !file.type || ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Only PDF, JPG, JPEG, and PNG files are allowed.',
    };
  }

  if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File size exceeds the 10 MB maximum limit.',
    };
  }

  return { valid: true, error: null };
}

/**
 * Validates partial draft fields:
 * Requires minimal identification (Director Full Name + valid NIC or Passport),
 * and validates any optional fields that have already been entered.
 */
export function validateDraftForm(form) {
  const errors = {};

  if (!normalizeText(form.directorFullName)) {
    errors.directorFullName = 'Director Full Name is required to save a draft.';
  }

  if (form.identificationType === IDENTIFICATION_TYPE.PASSPORT) {
    const passport = normalizePassport(form.passportNumber);
    if (!passport) {
      errors.passportNumber =
        'Passport Number is required when Identification Type is Passport.';
    } else if (!isValidPassport(passport)) {
      errors.passportNumber =
        'Passport Number must be 6–15 alphanumeric characters.';
    }
  } else {
    const nic = normalizeNic(form.nicNumber);
    if (!nic) {
      errors.nicNumber =
        'NIC Number is required when Identification Type is NIC.';
    } else if (!isValidNic(nic)) {
      errors.nicNumber =
        'Enter a valid Sri Lankan NIC (9 digits + V/X or 12 digits).';
    }
  }

  if (normalizeText(form.personalTin) && !isValidTin(form.personalTin)) {
    errors.personalTin = 'Personal TIN must be 9 digits (e.g., 123456789).';
  }

  if (
    normalizeText(form.contactNumber) &&
    !isValidContactNumber(form.contactNumber)
  ) {
    errors.contactNumber = 'Enter a valid contact number (9–15 digits).';
  }

  if (
    normalizeText(form.directorAppointmentDate) &&
    !isValidCalendarDate(form.directorAppointmentDate, { allowFuture: false })
  ) {
    errors.directorAppointmentDate =
      'Appointment date must be valid and cannot be in the future.';
  }

  const numericFields = [
    ['directorFees', 'Director Fees'],
    ['salaryFromCompany', 'Salary from Company'],
    ['dividendIncome', 'Dividend Income'],
    ['otherPersonalIncome', 'Other Personal Income'],
    ['governmentFee', 'Government Fee'],
    ['serviceFee', 'Service Fee'],
    ['paidAmount', 'Paid Amount'],
  ];

  for (const [key, label] of numericFields) {
    const parsed = parseNonNegativeAmount(form[key]);
    if (!parsed.valid) {
      errors[key] = `${label} must be zero or a positive LKR amount.`;
    }
  }

  if (
    normalizeText(form.paymentDate) &&
    !isValidCalendarDate(form.paymentDate, { allowFuture: false })
  ) {
    errors.paymentDate =
      'Payment date must be valid and cannot be in the future.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateStep(stepNumber, form, { isStorageAvailable = false } = {}) {
  const errors = {};

  if (stepNumber === 1) {
    if (!normalizeText(form.directorFullName)) {
      errors.directorFullName = 'Director Full Name is required.';
    }

    if (form.identificationType === IDENTIFICATION_TYPE.PASSPORT) {
      const passport = normalizePassport(form.passportNumber);
      if (!passport) {
        errors.passportNumber = 'Passport Number is required.';
      } else if (!isValidPassport(passport)) {
        errors.passportNumber =
          'Passport Number must be 6–15 alphanumeric characters.';
      }
    } else {
      const nic = normalizeNic(form.nicNumber);
      if (!nic) {
        errors.nicNumber = 'NIC Number is required.';
      } else if (!isValidNic(nic)) {
        errors.nicNumber =
          'Enter a valid Sri Lankan NIC (9 digits + V/X or 12 digits).';
      }
    }

    if (normalizeText(form.personalTin) && !isValidTin(form.personalTin)) {
      errors.personalTin = 'Personal TIN must be 9 digits (e.g., 123456789).';
    }

    if (!normalizeText(form.contactNumber)) {
      errors.contactNumber = 'Contact Number is required.';
    } else if (!isValidContactNumber(form.contactNumber)) {
      errors.contactNumber = 'Enter a valid contact number (9–15 digits).';
    }

    if (!normalizeText(form.residentialAddress)) {
      errors.residentialAddress = 'Residential Address is required.';
    }
  }

  if (stepNumber === 2) {
    if (!normalizeText(form.companyName)) {
      errors.companyName = 'Company Name is required.';
    }
    const pv = normalizePvNumber(form.pvRegistrationNumber);
    if (!pv || pv.length < 3) {
      errors.pvRegistrationNumber =
        'Valid PV Registration Number is required (e.g., PV 0012345).';
    }
    if (!normalizeText(form.companyAddress)) {
      errors.companyAddress = 'Company Address is required.';
    }
    if (!normalizeText(form.directorAppointmentDate)) {
      errors.directorAppointmentDate = 'Director Appointment Date is required.';
    } else if (
      !isValidCalendarDate(form.directorAppointmentDate, { allowFuture: false })
    ) {
      errors.directorAppointmentDate =
        'Appointment Date must be a valid past or current date.';
    }
  }

  if (stepNumber === 3) {
    if (!normalizeText(form.assessmentYear)) {
      errors.assessmentYear = 'Assessment Year is required.';
    }
    const incomeFields = [
      ['directorFees', 'Director Fees'],
      ['salaryFromCompany', 'Salary from Company'],
      ['dividendIncome', 'Dividend Income'],
      ['otherPersonalIncome', 'Other Personal Income'],
    ];
    for (const [key, label] of incomeFields) {
      const parsed = parseNonNegativeAmount(form[key]);
      if (!parsed.valid) {
        errors[key] = `${label} cannot be negative or non-numeric.`;
      }
    }
  }

  if (stepNumber === 4) {
    for (const cat of ITFD_DOCUMENT_CATEGORIES) {
      const entry = form.documents?.[cat.key];
      const hasUploadedFile = Boolean(entry?.file?.storagePath);
      const status = entry?.availabilityStatus || DOCUMENT_AVAILABILITY.PENDING;

      if (cat.requiredForSubmit) {
        if (isStorageAvailable) {
          if (
            !hasUploadedFile &&
            status !== DOCUMENT_AVAILABILITY.AVAILABLE
          ) {
            errors[`doc_${cat.key}`] =
              `${cat.label} must be uploaded or marked Available before submission.`;
          }
        } else if (status !== DOCUMENT_AVAILABILITY.AVAILABLE) {
          errors[`doc_${cat.key}`] =
            `${cat.label} must be marked Available before submission.`;
        }
      } else if (status === DOCUMENT_AVAILABILITY.PENDING && !hasUploadedFile) {
        errors[`doc_${cat.key}`] =
          `Select Available or Not Applicable for ${cat.label}.`;
      }
    }
  }

  if (stepNumber === 5) {
    const gov = parseNonNegativeAmount(form.governmentFee);
    const svc = parseNonNegativeAmount(form.serviceFee);
    const paid = parseNonNegativeAmount(form.paidAmount);

    if (!gov.valid) {
      errors.governmentFee = 'Government Fee must be 0 or greater.';
    }
    if (!svc.valid) {
      errors.serviceFee = 'Service Fee must be 0 or greater.';
    }
    if (!paid.valid) {
      errors.paidAmount = 'Paid Amount must be 0 or greater.';
    }

    const { totalFee, paidAmount } = calculateFeeTotals(form);
    if (paid.valid && paidAmount > totalFee) {
      errors.paidAmount =
        'Paid Amount cannot exceed the Total Fee (Government + Service).';
    }

    if (form.paymentStatus === PAYMENT_STATUS.UNPAID) {
      if (paidAmount > 0) {
        errors.paymentStatus =
          'Payment Status cannot be Unpaid when Paid Amount is greater than 0.';
      }
    } else if (form.paymentStatus === PAYMENT_STATUS.PARTIAL) {
      if (totalFee <= 0) {
        errors.totalFee =
          'Enter Government Fee or Service Fee before recording a Partial payment.';
      }
      if (paidAmount <= 0 || paidAmount >= totalFee) {
        errors.paidAmount =
          'For Partial status, Paid Amount must be greater than 0 and less than Total Fee.';
      }
      if (!normalizeText(form.paymentDate)) {
        errors.paymentDate = 'Payment Date is required for Partial payment.';
      } else if (!isValidCalendarDate(form.paymentDate, { allowFuture: false })) {
        errors.paymentDate =
          'Payment Date must be valid and cannot be in the future.';
      }
      if (!normalizeText(form.receiptNumber)) {
        errors.receiptNumber =
          'Receipt Number is required for Partial payment.';
      }
    } else if (form.paymentStatus === PAYMENT_STATUS.PAID) {
      if (totalFee <= 0) {
        errors.totalFee =
          'Total Fee must be greater than 0 when marking payment as Paid.';
      } else if (Math.abs(paidAmount - totalFee) > 0.001) {
        errors.paidAmount =
          'For Paid status, Paid Amount must equal the Total Fee.';
      }
      if (!normalizeText(form.paymentDate)) {
        errors.paymentDate = 'Payment Date is required when Paid.';
      } else if (!isValidCalendarDate(form.paymentDate, { allowFuture: false })) {
        errors.paymentDate =
          'Payment Date must be valid and cannot be in the future.';
      }
      if (!normalizeText(form.receiptNumber)) {
        errors.receiptNumber = 'Receipt Number is required when Paid.';
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateForSubmission(form, options = {}) {
  const allErrors = {};
  let firstInvalidStep = null;

  for (let step = 1; step <= 5; step += 1) {
    const res = validateStep(step, form, options);
    if (!res.isValid) {
      if (firstInvalidStep === null) {
        firstInvalidStep = step;
      }
      Object.assign(allErrors, res.errors);
    }
  }

  return {
    isValid: Object.keys(allErrors).length === 0,
    errors: allErrors,
    firstInvalidStep,
  };
}
