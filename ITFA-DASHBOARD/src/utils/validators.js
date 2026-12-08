import { DEFAULT_SETTINGS } from './constants.js';
import { toNumber } from './formatters.js';

const NIC_REGEX = /^(?:\d{12}|\d{9}[VvXx])$/;
const PHONE_REGEX = /^\d{10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidNIC(nic) {
  return NIC_REGEX.test(String(nic || '').trim());
}

export function isValidTIN(tin, settings = DEFAULT_SETTINGS) {
  const val = String(tin || '').trim();
  if (!val) return false;
  try {
    const regex = new RegExp(settings?.tinPattern || DEFAULT_SETTINGS.tinPattern);
    return regex.test(val);
  } catch {
    return /^\d{10}$/.test(val);
  }
}

export function isValidVTIN(vtin, settings = DEFAULT_SETTINGS) {
  const val = String(vtin || '').trim();
  if (!val) return true; // optional unless filled
  try {
    const regex = new RegExp(settings?.vtinPattern || DEFAULT_SETTINGS.vtinPattern);
    return regex.test(val);
  } catch {
    return /^[A-Za-z0-9-]{6,15}$/.test(val);
  }
}

export function isValidPhone(phone) {
  const val = String(phone || '').trim();
  if (!val) return true;
  return PHONE_REGEX.test(val);
}

export function isValidEmail(email) {
  const val = String(email || '').trim();
  if (!val) return true;
  return EMAIL_REGEX.test(val);
}

export function validateTaxpayerForm(data, settings = DEFAULT_SETTINGS) {
  const errors = {};

  if (!String(data.fullName || '').trim()) {
    errors.fullName = 'Full Name is required.';
  }

  if (!String(data.nicNumber || '').trim()) {
    errors.nicNumber = 'NIC Number is required.';
  } else if (!isValidNIC(data.nicNumber)) {
    errors.nicNumber = 'NIC must be 12 digits or 9 digits followed by V or X.';
  }

  if (!String(data.tinNumber || '').trim()) {
    errors.tinNumber = 'TIN Number is required.';
  } else if (!isValidTIN(data.tinNumber, settings)) {
    errors.tinNumber = settings?.tinRuleDescription || 'TIN must match the configured 10-digit rule.';
  }

  if (String(data.vtinNumber || '').trim() && !isValidVTIN(data.vtinNumber, settings)) {
    errors.vtinNumber = settings?.vtinRuleDescription || 'VTIN format is invalid.';
  }

  if (String(data.phoneNumber || '').trim() && !isValidPhone(data.phoneNumber)) {
    errors.phoneNumber = 'Phone number must contain exactly 10 digits.';
  }

  if (String(data.emailAddress || '').trim() && !isValidEmail(data.emailAddress)) {
    errors.emailAddress = 'Enter a valid email address.';
  }

  if (data.maritalStatus === 'Married' && !String(data.spouseName || '').trim()) {
    errors.spouseName = 'Spouse Name is required when Marital Status is Married.';
  }

  return errors;
}

export function validateFilingForSubmit({
  personal,
  employment,
  otherIncome,
  deductions,
  calculation,
  documents = [],
  taxRule,
  settings = DEFAULT_SETTINGS,
}) {
  const errors = validateTaxpayerForm(personal, settings);

  // Bank info required when refund is claimed
  const refundAmount = toNumber(calculation?.refundAmount);
  if (refundAmount > 0) {
    if (!String(personal.bankName || '').trim()) {
      errors.bankName = 'Bank Name is required when a refund is claimed.';
    }
    if (!String(personal.bankAccountNumber || '').trim()) {
      errors.bankAccountNumber = 'Bank Account Number is required when a refund is claimed.';
    }
    if (!String(personal.bankAccountHolder || '').trim()) {
      errors.bankAccountHolder = 'Account Holder Name is required when a refund is claimed.';
    }
  }

  // Numeric sanity checks
  const numericFields = [
    ['annualSalary', employment?.annualSalary],
    ['apitDeducted', employment?.apitDeducted],
    ['epf', employment?.epf],
    ['etf', employment?.etf],
    ['businessIncome', otherIncome?.businessIncome],
    ['rentalIncome', otherIncome?.rentalIncome],
    ['bankInterest', otherIncome?.bankInterest],
    ['dividendIncome', otherIncome?.dividendIncome],
    ['foreignIncome', otherIncome?.foreignIncome],
    ['otherIncome', otherIncome?.otherIncome],
    ['aitCredits', otherIncome?.aitCredits],
  ];
  for (const [key, val] of numericFields) {
    if (toNumber(val) < 0) {
      errors[key] = 'Amount cannot be negative.';
    }
  }

  // Verified tax rules check
  if (settings?.requireVerifiedRulesForSubmission !== false && !calculation?.rulesVerified) {
    errors.taxRules =
      'Cannot submit filing: Tax rules for the selected Assessment Year are not verified in Settings & ITFA Rules.';
  }

  // Document checklist validation
  const checklist = taxRule?.documentChecklist || {};
  const docTypesPresent = new Set(documents.map((d) => d.documentType));

  if (checklist.nicCopyRequired && !docTypesPresent.has('NIC Copy')) {
    errors.docNicCopy = 'NIC Copy document upload is required before submission.';
  }
  if (
    (checklist.t10RequiredWhenSalaryPositive ?? true) &&
    toNumber(employment?.annualSalary) > 0 &&
    !docTypesPresent.has('T10')
  ) {
    errors.docT10 = 'T10 document is required when Annual Salary is greater than LKR 0.';
  }
  if (
    checklist.bankCertRequiredWhenInterestPositive &&
    toNumber(otherIncome?.bankInterest) > 0 &&
    !docTypesPresent.has('Bank Interest Certificate')
  ) {
    errors.docBankInterest = 'Bank Interest Certificate is required when Bank Interest is declared.';
  }
  if (
    checklist.rentAgreementRequiredWhenRentPositive &&
    toNumber(otherIncome?.rentalIncome) > 0 &&
    !docTypesPresent.has('Rent Agreement')
  ) {
    errors.docRentAgreement = 'Rent Agreement is required when Rental Income is declared.';
  }
  if (
    checklist.donationReceiptRequiredWhenDonationPositive &&
    toNumber(deductions?.donations) > 0 &&
    !docTypesPresent.has('Donation Receipt')
  ) {
    errors.docDonation = 'Donation Receipt is required when Donations relief is claimed.';
  }
  if (
    checklist.insuranceReceiptRequiredWhenInsurancePositive &&
    toNumber(deductions?.lifeInsurance) > 0 &&
    !docTypesPresent.has('Insurance Receipt')
  ) {
    errors.docInsurance = 'Insurance Receipt is required when Life Insurance relief is claimed.';
  }

  return errors;
}

export function computeMissingItems({
  personal = {},
  employment = {},
  otherIncome = {},
  deductions = {},
  calculation = {},
  documents = [],
  taxRule = null,
}) {
  const missingFields = [];
  const missingDocuments = [];

  if (!String(personal.fullName || '').trim()) missingFields.push('Full Name');
  if (!String(personal.nicNumber || '').trim()) missingFields.push('NIC Number');
  if (!String(personal.tinNumber || '').trim()) missingFields.push('TIN Number');
  if (personal.maritalStatus === 'Married' && !String(personal.spouseName || '').trim()) {
    missingFields.push('Spouse Name');
  }
  if (toNumber(calculation?.refundAmount) > 0 && !String(personal.bankAccountNumber || '').trim()) {
    missingFields.push('Bank Account Details (for Refund)');
  }

  const docTypes = new Set(documents.map((d) => d.documentType));
  const checklist = taxRule?.documentChecklist || {
    nicCopyRequired: true,
    t10RequiredWhenSalaryPositive: true,
  };

  if (checklist.nicCopyRequired && !docTypes.has('NIC Copy')) {
    missingDocuments.push('NIC Copy');
  }
  if (
    (checklist.t10RequiredWhenSalaryPositive ?? true) &&
    toNumber(employment.annualSalary) > 0 &&
    !docTypes.has('T10')
  ) {
    missingDocuments.push('T10');
  }
  if (
    checklist.bankCertRequiredWhenInterestPositive &&
    toNumber(otherIncome.bankInterest) > 0 &&
    !docTypes.has('Bank Interest Certificate')
  ) {
    missingDocuments.push('Bank Interest Certificate');
  }
  if (
    checklist.rentAgreementRequiredWhenRentPositive &&
    toNumber(otherIncome.rentalIncome) > 0 &&
    !docTypes.has('Rent Agreement')
  ) {
    missingDocuments.push('Rent Agreement');
  }
  if (
    checklist.donationReceiptRequiredWhenDonationPositive &&
    toNumber(deductions.donations) > 0 &&
    !docTypes.has('Donation Receipt')
  ) {
    missingDocuments.push('Donation Receipt');
  }
  if (
    checklist.insuranceReceiptRequiredWhenInsurancePositive &&
    toNumber(deductions.lifeInsurance) > 0 &&
    !docTypes.has('Insurance Receipt')
  ) {
    missingDocuments.push('Insurance Receipt');
  }

  return { missingFields, missingDocuments };
}

export function validateUploadFile(file, settings = DEFAULT_SETTINGS) {
  if (!file) return 'No file selected.';
  const maxMB = toNumber(settings?.maxUploadSizeMB) || 10;
  const maxBytes = maxMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds maximum allowed ${maxMB} MB.`;
  }
  const allowedExts = settings?.allowedFileExtensions || ['pdf', 'jpg', 'jpeg', 'png', 'webp'];
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!allowedExts.includes(ext)) {
    return `Unsupported file type ".${ext}". Allowed: ${allowedExts.join(', ').toUpperCase()}.`;
  }
  return null;
}
