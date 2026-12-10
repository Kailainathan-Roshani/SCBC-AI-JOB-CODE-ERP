import {
  ACCOUNT_TYPES,
  APPLICANT_TYPES,
  DISTRICTS,
  DOC_TYPES,
  LIMITS,
  PAYMENT_STATUS,
  REGISTRATION_TYPES,
} from '../constants.js';
import { isValidFee } from './fees.js';

const s = (v) => String(v ?? '').trim();

// Sri Lankan NIC & Passport patterns (SOP Section 8)
const OLD_NIC_RE = /^[0-9]{9}[vVxX]$/;
const NEW_NIC_RE = /^[0-9]{12}$/;
const PASSPORT_RE = /^[A-Za-z0-9]{6,15}$/;

// Valid Sri Lankan phone: 10 digits starting with 0 OR +94 followed by 9 digits
const PHONE_CLEAN_RE = /^(?:0[0-9]{9}|\+94[0-9]{9})$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-z][A-Za-z\s.'-]{1,119}$/;
const BR_PV_RE = /^[A-Z0-9]{3,30}$/;
const TIN_VAT_RE = /^[A-Za-z0-9]{9,15}$/;
const BANK_ACCOUNT_RE = /^[0-9]{6,20}$/;

export function isValidPhone(value) {
  const raw = s(value);
  if (!raw) return false;
  if (/[^0-9+\s-]/.test(raw)) return false;
  const normalized = raw.replace(/[\s-]/g, '');
  return PHONE_CLEAN_RE.test(normalized);
}

export function isValidEmail(value) {
  return EMAIL_RE.test(s(value));
}

export function isValidName(value) {
  const v = s(value);
  return v.length >= 2 && v.length <= 120 && NAME_RE.test(v);
}

export function isValidBrPvNumber(value) {
  const normalized = s(value).toUpperCase();
  return BR_PV_RE.test(normalized);
}

// Rejects malformed NIC entries (e.g., 8 digits + V, 9 digits without V, 11-digit numeric)
export function isValidNicOrPassport(value) {
  const v = s(value);
  if (!v) return false;
  if (/^\d+[vVxX]$/.test(v)) return OLD_NIC_RE.test(v);
  if (/^\d+$/.test(v)) return NEW_NIC_RE.test(v);
  return PASSPORT_RE.test(v);
}

export function isValidTin(value) {
  return TIN_VAT_RE.test(s(value));
}

export function isValidVat(value) {
  const v = s(value);
  if (!v) return true; // optional
  return TIN_VAT_RE.test(v);
}

export function isValidBankAccount(value) {
  return BANK_ACCOUNT_RE.test(s(value));
}

export function isValidDateStr(value) {
  const str = s(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isDocumentRequired(docKey, form) {
  if (docKey === 'form1Or20') {
    return form?.applicantDetails?.applicantType === 'Private Limited Company';
  }
  if (docKey === 'vatCertificate') {
    return s(form?.taxBankDetails?.vatNumber).length > 0;
  }
  const meta = DOC_TYPES.find((d) => d.key === docKey);
  return Boolean(meta?.required);
}

export function getRequiredDocKeys(form) {
  return DOC_TYPES.filter((d) => isDocumentRequired(d.key, form)).map((d) => d.key);
}

function validateLength(errors, path, value, label, min, max) {
  const v = s(value);
  if (!v) {
    errors[path] = `${label} is required.`;
    return false;
  }
  if (v.length < min || v.length > max) {
    errors[path] = `${label} must be between ${min} and ${max} characters.`;
    return false;
  }
  return true;
}

export function validatePayment(payment = {}) {
  const errors = {};
  if (!PAYMENT_STATUS.includes(payment.status)) {
    errors['payment.status'] = 'Select a valid Payment Status.';
  }
  if (payment.status === 'Partial' || payment.status === 'Paid') {
    if (!s(payment.date)) {
      errors['payment.date'] = 'Payment Date is required when status is Partial or Paid.';
    } else if (!isValidDateStr(payment.date)) {
      errors['payment.date'] = 'Enter a valid Payment Date (YYYY-MM-DD).';
    }
    if (!s(payment.receiptNo)) {
      errors['payment.receiptNo'] = 'Receipt / Reference Number is required when status is Partial or Paid.';
    } else if (s(payment.receiptNo).length > 80) {
      errors['payment.receiptNo'] = 'Receipt / Reference Number must be 80 characters or fewer.';
    }
  }
  return errors;
}

const STEP_VALIDATORS = {
  1: (form, errors) => {
    const a = form?.applicantDetails || {};
    if (!APPLICANT_TYPES.includes(a.applicantType)) {
      errors['applicantDetails.applicantType'] = 'Select a valid Applicant Type.';
    }
    validateLength(errors, 'applicantDetails.businessName', a.businessName, 'Business / Company Name', 2, 150);

    const br = s(a.brPvNumber).toUpperCase();
    if (!br) {
      errors['applicantDetails.brPvNumber'] = 'BR / PV Registration Number is required.';
    } else if (!BR_PV_RE.test(br)) {
      errors['applicantDetails.brPvNumber'] = 'BR / PV Number must be 3-30 alphanumeric characters (A-Z, 0-9).';
    }

    validateLength(errors, 'applicantDetails.registeredAddress', a.registeredAddress, 'Registered Address', 5, 250);

    if (!DISTRICTS.includes(a.district)) {
      errors['applicantDetails.district'] = 'Select a valid Sri Lankan district.';
    }

    if (!s(a.contactNumber)) {
      errors['applicantDetails.contactNumber'] = 'Contact Number is required.';
    } else if (!isValidPhone(a.contactNumber)) {
      errors['applicantDetails.contactNumber'] = 'Enter a valid 10-digit Sri Lankan phone starting with 0 or +94 format.';
    }

    if (!s(a.email)) {
      errors['applicantDetails.email'] = 'Email Address is required.';
    } else if (!isValidEmail(a.email)) {
      errors['applicantDetails.email'] = 'Enter a valid Email Address.';
    }

    if (!REGISTRATION_TYPES.includes(a.registrationType)) {
      errors['applicantDetails.registrationType'] = 'Select a valid Registration Type.';
    }

    validateLength(errors, 'applicantDetails.natureOfGoods', a.natureOfGoods, 'Nature of Goods', 3, 200);
  },

  2: (form, errors) => {
    const rows = Array.isArray(form?.proprietorsDirectors) ? form.proprietorsDirectors : [];
    if (rows.length < LIMITS.MIN_PROPRIETORS) {
      errors.proprietorsDirectors = `At least ${LIMITS.MIN_PROPRIETORS} proprietor or director is required.`;
      return;
    }

    rows.forEach((row, index) => {
      if (!s(row?.fullName)) {
        errors[`proprietorsDirectors.${index}.fullName`] = 'Full Name is required.';
      } else if (!isValidName(row.fullName)) {
        errors[`proprietorsDirectors.${index}.fullName`] = 'Enter a valid Full Name (letters, spaces, dots, apostrophes, hyphens only).';
      }

      if (!s(row?.nicPassport)) {
        errors[`proprietorsDirectors.${index}.nicPassport`] = 'NIC / Passport Number is required.';
      } else if (!isValidNicOrPassport(row.nicPassport)) {
        errors[`proprietorsDirectors.${index}.nicPassport`] = 'Enter a valid old NIC (9 digits + V/X), new NIC (12 digits), or Passport (6-15 alphanumeric chars).';
      }

      validateLength(errors, `proprietorsDirectors.${index}.designation`, row?.designation, 'Designation', 2, 80);
      validateLength(errors, `proprietorsDirectors.${index}.residentialAddress`, row?.residentialAddress, 'Residential Address', 5, 250);

      if (!s(row?.contactNumber)) {
        errors[`proprietorsDirectors.${index}.contactNumber`] = 'Contact Number is required.';
      } else if (!isValidPhone(row.contactNumber)) {
        errors[`proprietorsDirectors.${index}.contactNumber`] = 'Enter a valid 10-digit number starting with 0 or +94 format.';
      }
    });
  },

  3: (form, errors) => {
    const t = form?.taxBankDetails || {};
    if (!s(t.tinNumber)) {
      errors['taxBankDetails.tinNumber'] = 'TIN Number is required.';
    } else if (!isValidTin(t.tinNumber)) {
      errors['taxBankDetails.tinNumber'] = 'TIN Number must be 9-15 alphanumeric characters.';
    }

    if (s(t.vatNumber) && !isValidVat(t.vatNumber)) {
      errors['taxBankDetails.vatNumber'] = 'VAT Registration Number must be 9-15 alphanumeric characters.';
    }

    validateLength(errors, 'taxBankDetails.bankName', t.bankName, 'Bank Name', 2, 100);
    validateLength(errors, 'taxBankDetails.branchName', t.branchName, 'Branch Name', 2, 100);

    if (!s(t.accountNumber)) {
      errors['taxBankDetails.accountNumber'] = 'Account Number is required.';
    } else if (!isValidBankAccount(t.accountNumber)) {
      errors['taxBankDetails.accountNumber'] = 'Account Number must be 6-20 numeric digits.';
    }

    if (!ACCOUNT_TYPES.includes(t.accountType)) {
      errors['taxBankDetails.accountType'] = 'Select a valid Account Type.';
    }
  },

  4: (form, errors) => {
  // Documents may remain pending during initial staff submission.
  // Actual file upload is not required to continue the application.
},

  5: (form, errors) => {
    const fees = form?.fees || {};
    if (!isValidFee(fees.governmentFee)) {
      errors['fees.governmentFee'] = 'Government / Customs Fee is required and must be 0 or greater.';
    }
    if (!isValidFee(fees.serviceFee)) {
      errors['fees.serviceFee'] = 'SCBC Service Fee is required and must be 0 or greater.';
    }
    Object.assign(errors, validatePayment(form?.payment));
  },
};

export function validateStep(stepNumber, form) {
  const validator = STEP_VALIDATORS[stepNumber];
  if (!validator) return {};
  const errors = {};
  validator(form, errors);
  return errors;
}

export function validateForSubmit(form) {
  const errors = {};
  const stepsWithErrors = [];
  for (const stepNum of [1, 2, 3, 4, 5]) {
    const stepErrors = validateStep(stepNum, form);
    if (Object.keys(stepErrors).length > 0) {
      stepsWithErrors.push(stepNum);
      Object.assign(errors, stepErrors);
    }
  }
  return {
    ok: stepsWithErrors.length === 0,
    errors,
    stepsWithErrors,
  };
}

export function getFileExtension(fileName) {
  const name = s(fileName).toLowerCase();
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx) : '';
}

export function validateFile(file) {
  if (!file) return 'Please choose a file to upload.';
  const ext = getFileExtension(file.name);
  if (!LIMITS.ALLOWED_EXT.includes(ext)) {
    return 'Invalid file extension. Only .pdf, .jpg, .jpeg, and .png files are allowed.';
  }
  if (!LIMITS.ALLOWED_MIME.includes(file.type)) {
    return 'Invalid file MIME type. Only PDF, JPG/JPEG, and PNG files are allowed.';
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return 'The selected file is empty (0 bytes).';
  }
  if (file.size > LIMITS.MAX_FILE_BYTES) {
    return `File size exceeds the ${LIMITS.MAX_FILE_MB} MB maximum limit.`;
  }
  return null;
}
