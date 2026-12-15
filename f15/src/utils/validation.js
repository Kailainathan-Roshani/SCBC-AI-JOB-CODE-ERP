const EMAIL_REGEX = /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
const NAME_REGEX = /^[\p{Script=Latin}\p{Script=Tamil}]+(?:[ '\u2019-][\p{Script=Latin}\p{Script=Tamil}]+)*$/u;
const COMPANY_NAME_REGEX = /^[\p{L}\p{N}]+(?:[\p{L}\p{N} .,'&()\-/]*[\p{L}\p{N})])?$/u;
const ADDRESS_REGEX = /^[\p{L}\p{N}\s,.'()/#&-]+$/u;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const COMPANY_TYPES = ['Private Limited Company', 'Public Limited Company', 'Company Limited by Guarantee', 'Unlimited Company', 'Overseas / Foreign Registered Company'];
const SHARE_CLASSES = ['Ordinary Shares', 'Preference Shares', 'Redeemable Preference Shares', 'Class A Voting Shares', 'Class B Non-Voting Shares'];
const CURRENCIES = ['USD', 'LKR', 'GBP', 'EUR', 'SGD', 'AUD'];

export function normalizeNic(value = '') {
  return String(value).replace(/[vVxX]$/, (suffix) => suffix.toUpperCase());
}

function identityError(value) {
  const identity = String(value || '').trim();
  if (!identity) return null;
  // NIC-like identifiers start with digits; passport and corporate registrations generally start with letters.
  if (/^\d/.test(identity)) {
    if (/^\d{12}$/.test(identity) || /^\d{9}[vVxX]$/i.test(identity)) return null;
    if (/^\d+[vVxX]$/.test(identity)) return 'Old NIC must contain exactly 9 digits followed by V or X.';
    return 'Enter a 12-digit new NIC or 9 digits followed by V or X.';
  }
  return null;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateDate(errors, data, field, label, { notFuture = false } = {}) {
  if (!data[field]) {
    errors[field] = `${label} is required.`;
  } else if (!validDate(data[field])) {
    errors[field] = `Enter a valid ${label.toLowerCase()}.`;
  } else if (notFuture && data[field] > new Date().toISOString().slice(0, 10)) {
    errors[field] = `${label} cannot be in the future.`;
  }
}

function validateName(errors, value, field, label) {
  const name = String(value || '');
  if (!name.trim()) errors[field] = `${label} is required.`;
  else if (name !== name.trim() || !NAME_REGEX.test(name)) {
    errors[field] = `${label} may contain English or Tamil letters with single spaces, apostrophes, or hyphens only.`;
  }
}

function validateAddress(errors, value, field, label) {
  const address = String(value || '');
  if (!address.trim()) errors[field] = `${label} is required.`;
  else if (address.trim().length < 5 || !ADDRESS_REGEX.test(address.trim())) {
    errors[field] = `${label} must be at least 5 characters and use letters, numbers, spaces, commas, or basic punctuation.`;
  }
}

function duplicateError(value, records = [], field, currentId) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return false;
  return records.some((record) => record?.id !== currentId &&
    String(record?.[field] || '').trim().toLowerCase() === normalized);
}

export function validatePhone(value) {
  const phone = String(value || '');
  if (!/^07\d{8}$/.test(phone)) return 'Enter a 10-digit Sri Lankan mobile number starting with 07.';
  return '';
}

export function validatePostalCode(value) {
  return /^\d{5}$/.test(String(value || '')) ? '' : 'Postal code must contain exactly 5 digits.';
}

export function validateAttachmentFile(file) {
  if (!file || !file.name || !file.size) return 'Choose a non-empty PDF, JPG, or PNG file.';
  if (file.size > MAX_UPLOAD_BYTES) return 'File size must be 10 MB or less.';
  const allowed = /\.(pdf|jpe?g|png)$/i.test(file.name);
  const mimeAllowed = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type);
  if (!allowed || (file.type && !mimeAllowed)) return 'Only PDF, JPG, and PNG files are allowed.';
  return '';
}

export async function validateAttachmentReadable(file) {
  const error = validateAttachmentFile(file);
  if (error) return error;
  if (typeof file.slice !== 'function') return '';
  try {
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPdf && !isPng && !isJpeg) return 'The selected file is empty, unreadable, or does not match its file type.';
    return '';
  } catch {
    return 'The selected file could not be read. Choose another file.';
  }
}

export function validateCompanyDetails(data = {}, existingApplications = []) {
  const errors = {};
  const companyName = String(data.companyName || '').trim().replace(/\s+/g, ' ');
  if (!companyName) errors.companyName = 'Company name is required.';
  else if (!COMPANY_NAME_REGEX.test(companyName)) errors.companyName = 'Company name contains unsupported characters.';
  else if (existingApplications.some((app) => app?.id !== data.applicationId &&
    String(app?.companyName || '').trim().replace(/\s+/g, ' ').toLowerCase() === companyName.toLowerCase())) {
    errors.companyName = 'A return for this company name already exists.';
  }
  if (!data.registrationNumber?.trim()) errors.registrationNumber = 'Registration number is required.';
  else if (existingApplications.some((app) => app?.id !== data.applicationId &&
    String(app?.registrationNumber || '').trim().toLowerCase() === String(data.registrationNumber).trim().toLowerCase())) {
    errors.registrationNumber = 'This company registration number is already recorded.';
  }
  if (data.email?.trim() && existingApplications.some((app) => app?.id !== data.applicationId &&
    String(app?.companyEmail || app?.email || '').trim().toLowerCase() === data.email.trim().toLowerCase())) {
    errors.email = 'This email address is already associated with another company return.';
  }
  if (data.phone?.trim() && existingApplications.some((app) => app?.id !== data.applicationId &&
    String(app?.companyPhone || app?.phone || '') === data.phone)) {
    errors.phone = 'This phone number is already associated with another company return.';
  }
  if (!COMPANY_TYPES.includes(data.companyType)) errors.companyType = 'Select a valid company type.';
  validateDate(errors, data, 'incorporationDate', 'Incorporation date', { notFuture: true });
  validateDate(errors, data, 'annualReturnDate', 'Annual return date', { notFuture: true });
  validateDate(errors, data, 'financialYearEnd', 'Financial year-end date');
  validateAddress(errors, data.registeredAddress, 'registeredAddress', 'Registered office address');
  if (data.postalAddress?.trim()) validateAddress(errors, data.postalAddress, 'postalAddress', 'Postal address');
  if (!data.email?.trim()) {
    errors.email = 'Official email address is required.';
  } else if (!EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.phone?.trim()) errors.phone = 'Contact telephone number is required.';
  else if (validatePhone(data.phone)) errors.phone = validatePhone(data.phone);
  if (data.previousName?.trim() && !COMPANY_NAME_REGEX.test(data.previousName.trim())) {
    errors.previousName = 'Previous company name contains unsupported characters.';
  }
  if (
    validDate(data.incorporationDate) &&
    validDate(data.annualReturnDate) &&
    data.annualReturnDate < data.incorporationDate
  ) {
    errors.annualReturnDate = 'Annual return date cannot precede incorporation date.';
  }
  if (validDate(data.incorporationDate) && validDate(data.financialYearEnd) && data.financialYearEnd < data.incorporationDate) {
    errors.financialYearEnd = 'Financial year-end cannot precede incorporation.';
  }
  return errors;
}

export function validateShareCapitalItem(data = {}, existingRecords = [], currentId) {
  const errors = {};
  const shares = Number(data.numberOfShares);
  const nominal = Number(data.nominalValuePerShare);
  const paidUp = Number(data.paidUpAmount || 0);

  if (!SHARE_CLASSES.includes(data.shareClass)) errors.shareClass = 'Select a valid share class.';
  if (existingRecords.some((item) => item?.id !== currentId && item?.shareClass === data.shareClass)) {
    errors.shareClass = 'This share class is already recorded.';
  }
  if (!CURRENCIES.includes(data.currency)) errors.currency = 'Select a valid currency.';
  if (!shares || shares <= 0) errors.numberOfShares = 'Enter a positive number of shares.';
  if (Number(data.authorizedShares) > 0 && shares > Number(data.authorizedShares)) {
    errors.authorizedShares = 'Issued shares cannot exceed the authorized share count.';
  }
  if (!nominal || nominal <= 0) errors.nominalValuePerShare = 'Nominal value per share must be greater than 0.';
  if (paidUp < 0) errors.paidUpAmount = 'Paid-up amount cannot be negative.';
  if (shares > 0 && nominal > 0 && paidUp > shares * nominal + 0.001) {
    errors.paidUpAmount = 'Paid-up amount cannot exceed total nominal issued value.';
  }
  return errors;
}

export function validateShareholderItem(data = {}, existingRecords = [], currentId) {
  const errors = {};
  const shares = Number(data.numberOfShares);
  if (data.shareholderType === 'Corporate') {
    if (!data.fullName?.trim()) errors.fullName = 'Shareholder name is required.';
    else if (!COMPANY_NAME_REGEX.test(data.fullName.trim())) errors.fullName = 'Shareholder name contains unsupported characters.';
  } else validateName(errors, data.fullName, 'fullName', 'Shareholder name');
  if (!['Individual', 'Corporate'].includes(data.shareholderType)) errors.shareholderType = 'Select a valid shareholder type.';
  if (!data.idOrRegNumber?.trim()) errors.idOrRegNumber = 'NIC / Passport / Reg. No. is required.';
  else if (data.shareholderType === 'Individual' && identityError(data.idOrRegNumber)) errors.idOrRegNumber = identityError(data.idOrRegNumber);
  if (duplicateError(data.idOrRegNumber, existingRecords, 'idOrRegNumber', currentId)) {
    errors.idOrRegNumber = 'This NIC / registration number is already recorded.';
  }
  if (!SHARE_CLASSES.includes(data.shareClass)) errors.shareClass = 'Select a valid share class.';
  if (!shares || shares <= 0) errors.numberOfShares = 'Number of shares must be greater than 0.';
  validateAddress(errors, data.address, 'address', 'Address');
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (duplicateError(data.email, existingRecords, 'email', currentId)) errors.email = 'This email address is already recorded.';
  return errors;
}

export function validateDirectorItem(data = {}, existingRecords = [], currentId) {
  const errors = {};
  validateName(errors, data.fullName, 'fullName', 'Full name');
  if (!['Director', 'Managing Director', 'Executive Director', 'Non-Executive Director', 'Alternate Director'].includes(data.designation)) {
    errors.designation = 'Select a valid designation.';
  }
  if (!data.idOrPassport?.trim()) errors.idOrPassport = 'NIC / Passport number is required.';
  else if (identityError(data.idOrPassport)) errors.idOrPassport = identityError(data.idOrPassport);
  if (duplicateError(data.idOrPassport, existingRecords, 'idOrPassport', currentId)) errors.idOrPassport = 'This NIC / passport number is already recorded.';
  validateName(errors, data.nationality, 'nationality', 'Nationality');
  validateDate(errors, data, 'appointmentDate', 'Appointment date');
  validateAddress(errors, data.residentialAddress, 'residentialAddress', 'Residential address');
  if (data.cessationDate) {
    if (!validDate(data.cessationDate)) errors.cessationDate = 'Enter a valid cessation date.';
    else if (data.appointmentDate && data.cessationDate < data.appointmentDate) errors.cessationDate = 'Cessation date cannot precede appointment date.';
  }
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (duplicateError(data.email, existingRecords, 'email', currentId)) errors.email = 'This email address is already recorded.';
  return errors;
}

export function validateSecretary(data = {}) {
  const errors = {};
  if (data.secretaryType === 'Corporate') {
    if (!data.fullName?.trim()) errors.fullName = 'Company Secretary name is required.';
    else if (!COMPANY_NAME_REGEX.test(data.fullName.trim())) errors.fullName = 'Company Secretary name contains unsupported characters.';
  } else validateName(errors, data.fullName, 'fullName', 'Company Secretary name');
  if (!['Individual', 'Corporate Secretarial Firm'].includes(data.secretaryType)) errors.secretaryType = 'Select a valid secretary type.';
  if (!data.qualificationOrRegNo?.trim()) {
    errors.qualificationOrRegNo = 'Registration or professional membership number is required.';
  }
  validateDate(errors, data, 'appointmentDate', 'Appointment date');
  validateAddress(errors, data.address, 'address', 'Address');
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (data.phone?.trim() && validatePhone(data.phone)) errors.phone = validatePhone(data.phone);
  return errors;
}

export function validateAuditorAccounting(auditor = {}, accounting = {}) {
  const auditorErrors = {};
  if (auditor.auditorExempt) {
    if (!auditor.exemptionReason?.trim()) {
      auditorErrors.exemptionReason = 'Statutory exemption basis is required.';
    }
  } else {
    if (!auditor.firmName?.trim()) auditorErrors.firmName = 'Auditor / firm name is required.';
    else if (!COMPANY_NAME_REGEX.test(auditor.firmName.trim())) auditorErrors.firmName = 'Auditor / firm name contains unsupported characters.';
    if (!auditor.registrationNumber?.trim()) {
      auditorErrors.registrationNumber = 'Auditor registration number is required.';
    }
    validateName(auditorErrors, auditor.leadPartner, 'leadPartner', 'Lead engagement partner');
    validateDate(auditorErrors, auditor, 'appointmentDate', 'Appointment date');
    validateAddress(auditorErrors, auditor.officeAddress, 'officeAddress', 'Office address');
    if (auditor.email?.trim() && !EMAIL_REGEX.test(auditor.email.trim())) {
      auditorErrors.email = 'Enter a valid email address.';
    }
    if (auditor.phone?.trim() && validatePhone(auditor.phone)) auditorErrors.phone = validatePhone(auditor.phone);
  }

  const accountingErrors = {};
  validateAddress(accountingErrors, accounting.recordsLocation, 'recordsLocation', 'Location of accounting records');
  if (!accounting.accountingPeriodStart) {
    accountingErrors.accountingPeriodStart = 'Accounting period start date is required.';
  }
  if (accounting.accountingPeriodStart && !validDate(accounting.accountingPeriodStart)) {
    accountingErrors.accountingPeriodStart = 'Enter a valid accounting period start date.';
  }
  if (!accounting.accountingPeriodEnd) {
    accountingErrors.accountingPeriodEnd = 'Accounting period end date is required.';
  }
  if (accounting.accountingPeriodEnd && !validDate(accounting.accountingPeriodEnd)) {
    accountingErrors.accountingPeriodEnd = 'Enter a valid accounting period end date.';
  }
  if (
    accounting.accountingPeriodStart &&
    accounting.accountingPeriodEnd &&
    accounting.accountingPeriodEnd < accounting.accountingPeriodStart
  ) {
    accountingErrors.accountingPeriodEnd = 'Period end date cannot precede start date.';
  }
  if (!['IFRS', 'IFRS for SMEs', 'National GAAP', 'Cash Basis'].includes(accounting.accountingFramework)) {
    accountingErrors.accountingFramework = 'Select a valid accounting framework.';
  }
  validateName(accountingErrors, accounting.custodianName, 'custodianName', 'Records custodian name');

  return { auditorErrors, accountingErrors };
}

export function validateAgmDetails(data = {}) {
  const errors = {};
  if (!['Held', 'Written Resolution', 'Dispensed / Exempt'].includes(data.agmStatus)) errors.agmStatus = 'Select a valid AGM status.';
  if (data.agmStatus === 'Held') {
    validateDate(errors, data, 'agmDate', 'AGM date');
    if (!data.agmVenue?.trim()) errors.agmVenue = 'AGM venue / mode is required.';
    validateName(errors, data.chairperson, 'chairperson', 'Chairperson name');
    if (!data.quorumPresent?.toString().trim()) errors.quorumPresent = 'Quorum details are required.';
  } else if (data.agmStatus === 'Written Resolution' || data.agmStatus === 'Dispensed / Exempt') {
    validateDate(errors, data, 'resolutionDate', 'Resolution / dispensation date');
    if (!data.statutoryBasis?.trim()) errors.statutoryBasis = 'Statutory basis or resolution reference is required.';
  }
  if (data.agmVenue?.trim() && (data.agmVenue.trim().length < 5 || !ADDRESS_REGEX.test(data.agmVenue.trim()))) {
    errors.agmVenue = 'Venue must be at least 5 characters and contain only letters, numbers, spaces, or basic punctuation.';
  }
  return errors;
}

export function validateBeneficialOwnerItem(data = {}, existingRecords = [], currentId) {
  const errors = {};
  const pct = Number(data.ownershipPercentage);
  validateName(errors, data.fullName, 'fullName', 'Beneficial owner name');
  if (!data.idOrPassport?.trim()) errors.idOrPassport = 'NIC / Passport number is required.';
  else if (identityError(data.idOrPassport)) errors.idOrPassport = identityError(data.idOrPassport);
  if (duplicateError(data.idOrPassport, existingRecords, 'idOrPassport', currentId)) errors.idOrPassport = 'This NIC / passport number is already recorded.';
  validateName(errors, data.nationality, 'nationality', 'Nationality');
  if (!pct || pct <= 0 || pct > 100) {
    errors.ownershipPercentage = 'Ownership percentage must be between 0.01 and 100.';
  }
  if (![
    'Direct Shareholding (>= 10%)',
    'Indirect Shareholding via Intermediate Entity',
    'Voting Rights Control',
    'Right to Appoint / Remove Majority of Board',
    'Significant Influence or Effective Control',
  ].includes(data.controlNature)) errors.controlNature = 'Select a valid nature of ownership or control.';
  validateDate(errors, data, 'effectiveDate', 'Effective date');
  validateAddress(errors, data.residentialAddress, 'residentialAddress', 'Residential address');
  return errors;
}

export function evaluateBundleReadiness(bundle, existingApplications = []) {
  const {
    company,
    shareCapital = [],
    shareholders = [],
    directors = [],
    secretary,
    auditor,
    accountingRecord,
    agmDetail,
    beneficialOwners = [],
    attachments = [],
    application,
  } = bundle || {};

  const companyIssues = Object.values(validateCompanyDetails(company || {}, existingApplications));
  const capitalIssues = shareCapital.length === 0
    ? ['Add at least one share capital class.']
    : shareCapital.flatMap((item) => Object.values(validateShareCapitalItem(item, shareCapital, item.id)));
  const shareholderIssues = shareholders.length === 0
    ? ['Add at least one shareholder record.']
    : shareholders.flatMap((item) => Object.values(validateShareholderItem(item, shareholders, item.id)));

  const officerIssues = [];
  if (directors.length === 0) officerIssues.push('Add at least one director.');
  directors.forEach((item) => officerIssues.push(...Object.values(validateDirectorItem(item, directors, item.id))));
  const secErrors = Object.values(validateSecretary(secretary || {}));
  if (secErrors.length > 0) officerIssues.push(...secErrors);

  const { auditorErrors, accountingErrors } = validateAuditorAccounting(
    auditor || {},
    accountingRecord || {}
  );
  const auditorIssues = [
    ...Object.values(auditorErrors),
    ...Object.values(accountingErrors),
  ];

  const agmIssues = Object.values(validateAgmDetails(agmDetail || {}));

  const boIssues = beneficialOwners.length === 0 && !application?.beneficialOwnershipNotApplicable
    ? ['Add at least one beneficial owner or indicate that none are reportable.']
    : beneficialOwners.flatMap((item) => Object.values(validateBeneficialOwnerItem(item, beneficialOwners, item.id)));

  const attachmentIssues = attachments.length === 0
    ? ['Upload at least one supporting statutory document (e.g., Financial Statements).']
    : attachments.flatMap((item) => {
        const error = validateAttachmentFile({ name: item.fileName, size: item.fileSize, type: item.mimeType });
        return error ? [error] : [];
      });

  const checks = [
    { stepIndex: 0, id: 'company-details', title: 'Company Details', issues: companyIssues },
    { stepIndex: 1, id: 'share-capital', title: 'Share Capital', issues: capitalIssues },
    { stepIndex: 2, id: 'shareholders', title: 'Shareholders', issues: shareholderIssues },
    { stepIndex: 3, id: 'directors-secretary', title: 'Directors & Secretary', issues: officerIssues },
    { stepIndex: 4, id: 'auditor-accounting', title: 'Auditor & Accounting Records', issues: auditorIssues },
    { stepIndex: 5, id: 'agm-details', title: 'AGM Details', issues: agmIssues },
    { stepIndex: 6, id: 'beneficial-ownership', title: 'Beneficial Ownership', issues: boIssues },
    { stepIndex: 7, id: 'attachments', title: 'Attachments', issues: attachmentIssues },
  ].map((item) => ({ ...item, valid: item.issues.length === 0 }));

  const isReady = checks.every((c) => c.valid);
  return { checks, isReady };
}
