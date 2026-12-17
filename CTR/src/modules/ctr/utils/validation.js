import { CTR_DOCUMENT_STATUS, CTR_PAYMENT_STATUS } from '../constants';
import { computeDocumentSummary } from './documents';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export function validateStep1(application) {
  const errors = {};
  const company = application?.company || {};

  if (!company.name?.trim()) {
    errors['company.name'] = 'Company / entity name is required.';
  }
  if (!company.registrationNumber?.trim()) {
    errors['company.registrationNumber'] = 'Company registration number is required.';
  }
  if (!company.entityType?.trim()) {
    errors['company.entityType'] = 'Entity type is required.';
  }
  if (!company.incorporationDate?.trim()) {
    errors['company.incorporationDate'] = 'Date of incorporation is required.';
  }
  if (!company.businessNature?.trim()) {
    errors['company.businessNature'] = 'Principal business activity is required.';
  }
  if (!company.registeredAddress?.trim()) {
    errors['company.registeredAddress'] = 'Registered business address is required.';
  }
  if (!company.email?.trim()) {
    errors['company.email'] = 'Official company email is required.';
  } else if (!EMAIL_PATTERN.test(company.email.trim())) {
    errors['company.email'] = 'Enter a valid email address.';
  }
  if (!company.phone?.trim()) {
    errors['company.phone'] = 'Contact phone number is required.';
  } else if (!PHONE_PATTERN.test(company.phone.trim())) {
    errors['company.phone'] = 'Enter a valid phone number.';
  }
  if (!company.contactPersonName?.trim()) {
    errors['company.contactPersonName'] = 'Authorized contact person name is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateStep2(application) {
  const errors = {};
  const directors = Array.isArray(application?.directors) ? application.directors : [];

  if (directors.length === 0) {
    errors['directors'] = 'At least one director record is required.';
    return { valid: false, errors };
  }

  const seenIds = new Set();

  directors.forEach((director, idx) => {
    if (!director.fullName?.trim()) {
      errors[`directors.${idx}.fullName`] = `Director #${idx + 1} full name is required.`;
    }
    const idNumber = director.nicOrPassport?.trim() || '';
    if (!idNumber) {
      errors[`directors.${idx}.nicOrPassport`] = `Director #${idx + 1} NIC or Passport is required.`;
    } else {
      const normalizedId = idNumber.toUpperCase();
      if (seenIds.has(normalizedId)) {
        errors[`directors.${idx}.nicOrPassport`] =
          `Duplicate NIC/Passport "${idNumber}" found across directors.`;
      }
      seenIds.add(normalizedId);
    }
    if (!director.designation?.trim()) {
      errors[`directors.${idx}.designation`] = `Director #${idx + 1} designation is required.`;
    }
    if (director.email?.trim() && !EMAIL_PATTERN.test(director.email.trim())) {
      errors[`directors.${idx}.email`] = `Director #${idx + 1} email format is invalid.`;
    }
    if (director.phone?.trim() && !PHONE_PATTERN.test(director.phone.trim())) {
      errors[`directors.${idx}.phone`] = `Director #${idx + 1} phone format is invalid.`;
    }
  });

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateStep3(application, options = {}) {
  const errors = {};
  const { allowDevDummyBypass = false } = options;
  const summary = computeDocumentSummary(application?.documents || {});

  if (summary.status !== CTR_DOCUMENT_STATUS.COMPLETE && !allowDevDummyBypass) {
    errors['documents'] =
      `Required documents remain Document Pending (${summary.uploadedRequiredCount}/${summary.requiredCount} required documents uploaded).`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    documentSummary: summary,
  };
}

export function validateStep4(application) {
  const errors = {};
  const fees = application?.fees || {};
  const payment = application?.payment || {};

  if (Number(fees.discount || 0) < 0) {
    errors['fees.discount'] = 'Discount cannot be negative.';
  }
  if (Number(fees.discount || 0) > Number(fees.subtotal || 0)) {
    errors['fees.discount'] = 'Discount cannot exceed fee subtotal.';
  }

  const amountPaid = Number(payment.amountPaid || 0);
  if (amountPaid < 0) {
    errors['payment.amountPaid'] = 'Amount paid cannot be negative.';
  }
  if (amountPaid > Number(fees.totalFee || 0)) {
    errors['payment.amountPaid'] = 'Amount paid cannot exceed total payable fee.';
  }

  if (
    (payment.status === CTR_PAYMENT_STATUS.PAID || payment.status === CTR_PAYMENT_STATUS.PARTIAL) &&
    amountPaid <= 0
  ) {
    errors['payment.amountPaid'] = 'Enter the received payment amount.';
  }

  if (amountPaid > 0 && !payment.receiptNumber?.trim()) {
    errors['payment.receiptNumber'] = 'Payment receipt or transaction reference is required when payment is recorded.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateDraft(application) {
  const errors = {};
  if (!application?.company?.name?.trim()) {
    errors['company.name'] = 'Enter at least the Company Name before saving a draft.';
  }
  if (application?.company?.email?.trim() && !EMAIL_PATTERN.test(application.company.email.trim())) {
    errors['company.email'] = 'Enter a valid email address.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateFullSubmission(application, options = {}) {
  const step1 = validateStep1(application);
  const step2 = validateStep2(application);
  const step3 = validateStep3(application, options);
  const step4 = validateStep4(application);

  const errors = {
    ...step1.errors,
    ...step2.errors,
    ...step3.errors,
    ...step4.errors,
  };

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    stepValidations: {
      1: step1,
      2: step2,
      3: step3,
      4: step4,
    },
  };
}
