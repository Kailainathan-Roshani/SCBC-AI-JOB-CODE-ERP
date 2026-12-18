import { validateQuarterDates } from './dateUtils.js';

export function validateTIN(tin, patternStr = '^\\d{9}$') {
  if (!tin || !String(tin).trim()) return 'TIN Number is required.';
  const clean = String(tin).trim().toUpperCase();
  try {
    const regex = new RegExp(patternStr);
    if (!regex.test(clean)) {
      return 'TIN must follow the configured Sri Lankan TIN format (9 digits, e.g., 123456789).';
    }
  } catch {
    if (!/^\d{9}$/.test(clean)) {
      return 'TIN must contain 9 digits.';
    }
  }
  return null;
}

export function validatePhone(phone) {
  if (!phone || !String(phone).trim()) return 'Phone number is required.';
  const digits = String(phone).replace(/\s+/g, '');
  if (!/^\d{10}$/.test(digits)) {
    return 'Phone number must contain exactly 10 digits.';
  }
  return null;
}

export function validateEmail(email) {
  if (!email || !String(email).trim()) return 'Email ID is required.';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!re.test(String(email).trim())) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateCompanyForm(data, appSettings) {
  const errors = {};
  if (!data.companyName?.trim()) errors.companyName = 'Company Name is required.';
  const tinErr = validateTIN(data.tinNumber, appSettings?.tinPattern);
  if (tinErr) errors.tinNumber = tinErr;
  if (!data.brNumber?.trim()) errors.brNumber = 'BR Number is required.';
  if (!data.companyType?.trim()) errors.companyType = 'Company Type is required.';
  if (!data.businessAddress?.trim()) errors.businessAddress = 'Business Address is required.';
  const phoneErr = validatePhone(data.phoneNumber);
  if (phoneErr) errors.phoneNumber = phoneErr;
  const emailErr = validateEmail(data.emailId);
  if (emailErr) errors.emailId = emailErr;
  if (!data.contactPersonName?.trim()) errors.contactPersonName = 'Contact Person Name is required.';

  if (data.ssclRegistered === 'Yes' && !data.ssclRegistrationNumber?.trim()) {
    errors.ssclRegistrationNumber = 'SSCL Registration Number is required when SSCL Registered = Yes.';
  }
  if (data.vatRegistered === 'Yes' && !data.vatNumber?.trim()) {
    errors.vatNumber = 'VAT Number is required when VAT Registered = Yes.';
  }
  return errors;
}

export function validateUploadFile(file, appSettings) {
  if (!file) return 'No file selected.';
  const allowedExts = appSettings?.allowedFileExtensions || ['pdf', 'jpg', 'jpeg', 'png'];
  const maxSizeMB = Number(appSettings?.maxUploadSizeMB || 5);
  const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!allowedExts.includes(ext)) {
    return `Invalid file extension ".${ext}". Allowed: ${allowedExts.join(', ').toUpperCase()}.`;
  }
  if (file.type && !allowedMimes.includes(file.type.toLowerCase())) {
    return `Invalid file MIME type "${file.type}". Allowed: PDF, JPG, JPEG, PNG.`;
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `File exceeds maximum allowed size of ${maxSizeMB} MB.`;
  }
  if (file.size === 0) {
    return 'Selected file is empty (0 bytes).';
  }
  return null;
}

export function buildFilingDuplicateKey(tinNumber, assessmentYear, quarter) {
  const cleanTin = String(tinNumber || '').trim().toUpperCase();
  const cleanYear = String(assessmentYear || '').trim().replace(/\//g, '-');
  const cleanQuarter = String(quarter || '').trim().toUpperCase();
  return `${cleanTin}_${cleanYear}_${cleanQuarter}`;
}

export function validateFilingForm(data, { mode = 'save', appSettings, documents = [] }) {
  const errors = {};

  // Essential details even for draft
  if (!data.companyName?.trim()) errors.companyName = 'Company Name is required.';
  const tinErr = validateTIN(data.tinNumber, appSettings?.tinPattern);
  if (tinErr) errors.tinNumber = tinErr;
  if (!data.assessmentYear) errors.assessmentYear = 'Assessment Year is required.';
  if (!data.quarter) errors.quarter = 'Quarter is required.';

  if (data.assessmentYear && data.quarter && data.quarterStartDate && data.quarterEndDate) {
    const qErr = validateQuarterDates(
      data.assessmentYear,
      data.quarter,
      data.quarterStartDate,
      data.quarterEndDate,
      appSettings?.quarterMapping
    );
    if (qErr) errors.quarterEndDate = qErr;
  }

  const totalNum = Number(data.totalTurnover);
  const exemptNum = Number(data.exemptTurnover || 0);
  const adjNum = Number(data.turnoverAdjustment || 0);
  const paidNum = Number(data.alreadyPaid || 0);
  const penNum = Number(data.penaltyInterest || 0);

  if (data.totalTurnover !== '' && (Number.isNaN(totalNum) || totalNum < 0)) {
    errors.totalTurnover = 'Total Turnover cannot be negative or invalid.';
  }
  if (Number.isNaN(exemptNum) || exemptNum < 0) {
    errors.exemptTurnover = 'Exempt Turnover cannot be negative.';
  }
  if (Number.isNaN(adjNum) || adjNum < 0) {
    errors.turnoverAdjustment = 'Turnover Adjustment cannot be negative.';
  }
  if (exemptNum > (Number.isNaN(totalNum) ? 0 : totalNum)) {
    errors.exemptTurnover = 'Exempt Turnover cannot exceed Total Turnover.';
  }
  if (Number.isNaN(paidNum) || paidNum < 0) {
    errors.alreadyPaid = 'SSCL Already Paid cannot be negative.';
  }
  if (Number.isNaN(penNum) || penNum < 0) {
    errors.penaltyInterest = 'Penalty / Interest cannot be negative.';
  }

  if (mode === 'draft') {
    return errors;
  }

  // Full validation for Save Filing and Submit Filing
  if (!data.brNumber?.trim()) errors.brNumber = 'BR Number is required.';
  if (!data.companyType?.trim()) errors.companyType = 'Company Type is required.';
  if (!data.businessAddress?.trim()) errors.businessAddress = 'Business Address is required.';
  const phoneErr = validatePhone(data.phoneNumber);
  if (phoneErr) errors.phoneNumber = phoneErr;
  const emailErr = validateEmail(data.emailId);
  if (emailErr) errors.emailId = emailErr;
  if (!data.contactPersonName?.trim()) errors.contactPersonName = 'Contact Person Name is required.';

  if (data.ssclRegistered === 'Yes' && !data.ssclRegistrationNumber?.trim()) {
    errors.ssclRegistrationNumber = 'SSCL Registration Number is required when SSCL Registered = Yes.';
  }
  if (data.vatRegistered === 'Yes' && !data.vatNumber?.trim()) {
    errors.vatNumber = 'VAT Number is required when VAT Registered = Yes.';
  }

  if (data.totalTurnover === '' || data.totalTurnover === null || data.totalTurnover === undefined) {
    errors.totalTurnover = 'Total Turnover for the quarter is required.';
  }
  if (!data.taxableCategory) {
    errors.taxableCategory = 'Taxable Activity Category is required.';
  }

  if (mode === 'submit') {
    if (!data.filingDate) {
      errors.filingDate = 'Filing Date is required for submission.';
    }
    if (!data.irdAcknowledgementNumber?.trim()) {
      errors.irdAcknowledgementNumber = 'IRD Acknowledgement Number is required before final submission.';
    }
    const mandatoryTypes = appSettings?.mandatorySubmissionDocs || ['Sales Summary / Turnover Summary'];
    const uploadedTypes = new Set(documents.map((d) => d.documentType));
    const missing = mandatoryTypes.filter((t) => !uploadedTypes.has(t));
    if (missing.length > 0) {
      errors._documents = `Mandatory document(s) missing before submission: ${missing.join(', ')}.`;
    }
    if (data.filingStatus === 'Paid' && (!data.paymentDate || !data.paymentReferenceNumber?.trim())) {
      errors.paymentReferenceNumber = 'Payment Date and Payment Reference Number are required when status is Paid.';
    }
  }

  return errors;
}
