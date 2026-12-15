import { REQUIRED_DOCUMENT_CHECKLIST } from '../constants/checklist.js';

export function normalizeNic(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function normalizeDsRegNo(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

export function buildRegistryKeySlug(prefix, rawValue) {
  const cleaned = String(rawValue || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return '';
  return `${prefix}_${cleaned}`;
}

/**
 * Validates old (9 digits + V/X) and new (12 digits) Sri Lankan NIC formats.
 */
export function isValidSriLankanNic(value) {
  const nic = normalizeNic(value);
  return /^[0-9]{9}[VX]$/.test(nic) || /^[0-9]{12}$/.test(nic);
}

export function isValidEmail(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!String(value || '').trim()) return true;
  return digits.length >= 9 && digits.length <= 15;
}

export function validateStep1Owner(form) {
  const errors = {};
  if (!String(form.ownerFullName || '').trim()) {
    errors.ownerFullName = 'Owner full name is required.';
  }
  const nic = normalizeNic(form.ownerNic);
  if (!nic) {
    errors.ownerNic = 'Owner NIC number is required.';
  } else if (!isValidSriLankanNic(nic)) {
    errors.ownerNic =
      'Enter a valid NIC number (9 digits ending in V/X, or 12 digits).';
  }
  if (!isValidEmail(form.ownerEmail)) {
    errors.ownerEmail = 'Enter a valid owner email address.';
  }
  if (!isValidPhone(form.ownerPhone)) {
    errors.ownerPhone = 'Enter a valid contact number (at least 9 digits).';
  }
  return errors;
}

export function validateStep2Business(form) {
  const errors = {};
  if (!String(form.businessName || '').trim()) {
    errors.businessName = 'Business name is required.';
  }
  if (!String(form.dsRegistrationNumber || '').trim()) {
    errors.dsRegistrationNumber = 'DS registration number is required.';
  }
  if (!isValidEmail(form.businessEmail)) {
    errors.businessEmail = 'Enter a valid business email address.';
  }
  if (!isValidPhone(form.businessContact)) {
    errors.businessContact = 'Enter a valid business contact number.';
  }
  return errors;
}

export function validateStep3ChecklistAndPayment(form) {
  const errors = {};
  const checklist = form.documentChecklist || {};

  REQUIRED_DOCUMENT_CHECKLIST.forEach((item) => {
    if (item.required && !checklist[item.key]?.provided) {
      errors[`checklist_${item.key}`] = `${item.label} must be confirmed in the checklist.`;
    }
  });

  const paymentErrors = validatePayment(form.payment);
  return { ...errors, ...paymentErrors };
}

export function validatePayment(payment) {
  const errors = {};
  if (!payment || !payment.applicable) return errors;

  if (payment.amount !== '' && payment.amount !== null && payment.amount !== undefined) {
    const num = Number(payment.amount);
    if (Number.isNaN(num) || num < 0) {
      errors.paymentAmount = 'Payment amount must be a valid non-negative number.';
    }
  }
  if (payment.status === 'Paid' && !String(payment.receiptNumber || '').trim()) {
    errors.paymentReceiptNumber = 'Receipt number is required when payment status is Paid.';
  }
  return errors;
}

export function validateForDraft(form) {
  const errors = {};
  const hasOwnerName = Boolean(String(form.ownerFullName || '').trim());
  const hasBusinessName = Boolean(String(form.businessName || '').trim());
  if (!hasOwnerName && !hasBusinessName) {
    errors.general =
      'Enter at least the Owner Full Name or Business Name before saving a draft.';
  }
  const nic = normalizeNic(form.ownerNic);
  if (nic && !isValidSriLankanNic(nic)) {
    errors.ownerNic =
      'Enter a valid NIC number (9 digits ending in V/X, or 12 digits), or leave blank for draft.';
  }
  if (!isValidEmail(form.ownerEmail)) {
    errors.ownerEmail = 'Enter a valid owner email address.';
  }
  if (!isValidEmail(form.businessEmail)) {
    errors.businessEmail = 'Enter a valid business email address.';
  }
  Object.assign(errors, validatePayment(form.payment));
  return errors;
}

export function validateForSubmission(form) {
  return {
    ...validateStep1Owner(form),
    ...validateStep2Business(form),
    ...validateStep3ChecklistAndPayment(form),
  };
}
