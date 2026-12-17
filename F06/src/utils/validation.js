import { REQUIRED_DOCUMENT_CATEGORIES } from '../constants/formModules';
import { isPositiveInteger, todayISO, toNumber } from './formatters';
import { sumAllocatedShares } from './calculations';

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const PHONE_RE = /^07\d{8}$/;
const NIC_RE = /^(?:\d{12}|\d{9}[VvXx])$/;
const NAME_RE = /^[A-Za-z\u0B80-\u0BFF]+(?:[ '\u2019.-][A-Za-z\u0B80-\u0BFF]+)*$/;
const ADDRESS_RE = /^[A-Za-z0-9\u0B80-\u0BFF\s,./#\-():;]+$/;
const COMPANY_RE = /^[A-Za-z0-9\u0B80-\u0BFF\s&'.,()\-\/]+$/;

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

export function isValidNic(value) {
  const v = String(value || '').trim();
  return NIC_RE.test(v);
}

export function isValidNicOrPassport(value) {
  return isValidNic(value);
}

export function isValidPhone(value) {
  const v = String(value || '').trim();
  return /^\d+$/.test(v) && PHONE_RE.test(v);
}

export function isValidEmail(value) {
  const v = String(value || '').trim();
  return !/\s/.test(v) && EMAIL_RE.test(v);
}

export function isValidName(value) {
  const v = String(value || '').trim();
  return v === String(value || '') && v.length >= 2 && NAME_RE.test(v);
}

export function isValidAddress(value) {
  const v = String(value || '').trim();
  return v === String(value || '') && v.length >= 5 && v.length <= 500 && ADDRESS_RE.test(v);
}

export function isValidCompanyName(value) {
  const v = String(value || '').trim();
  return v === String(value || '') && v.length >= 2 && v.length <= 200 && COMPANY_RE.test(v);
}

export function isValidPostalCode(value) {
  const v = String(value || '').trim();
  return /^\d{5}$/.test(v);
}

export function isValidPassword(value) {
  const v = String(value || '');
  return v.length >= 8
    && /[A-Z]/.test(v)
    && /[a-z]/.test(v)
    && /\d/.test(v)
    && /[^A-Za-z0-9]/.test(v);
}

export function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = String(value).split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function dateNotFuture(value, label, errors, key) {
  if (!value) {
    errors[key] = `${label} is required.`;
    return;
  }
  if (!isValidIsoDate(value)) {
    errors[key] = `${label} must be a valid date.`;
    return;
  }
  if (value > todayISO()) {
    errors[key] = `${label} cannot be in the future.`;
  }
}

export function validateCompany(data = {}) {
  const errors = {};
  const name = String(data.companyName || '').trim();
  const reg = String(data.registrationNumber || '').trim();
  const address = String(data.companyAddress || '').trim();

  if (!isValidCompanyName(data.companyName)) {
    if (!name) errors.companyName = 'Enter the registered company name.';
    else if (String(data.companyName).trim() !== String(data.companyName)) errors.companyName = 'Company name cannot have leading or trailing spaces.';
    else errors.companyName = 'Company name contains unsupported characters.';
  }

  if (reg.length < 2) errors.registrationNumber = 'Enter the company registration number.';
  else if (reg.length > 40) errors.registrationNumber = 'Registration number must be 40 characters or fewer.';

  if (!isValidAddress(data.companyAddress)) {
    if (!address) errors.companyAddress = 'Enter the registered address.';
    else if (String(data.companyAddress).trim() !== String(data.companyAddress)) errors.companyAddress = 'Address cannot have leading or trailing spaces.';
    else if (address.length < 5) errors.companyAddress = 'Address must contain at least 5 characters.';
    else errors.companyAddress = 'Address contains unsupported characters.';
  }

  if (!data.companyType) errors.companyType = 'Select the company type.';

  dateNotFuture(data.incorporationDate, 'Incorporation date', errors, 'incorporationDate');
  return errors;
}

export function validateShareIssue(data = {}, company = null) {
  const errors = {};
  dateNotFuture(data.shareIssueDate, 'Share issue date', errors, 'shareIssueDate');

  if (
    data.shareIssueDate
    && company?.incorporationDate
    && isValidIsoDate(data.shareIssueDate)
    && data.shareIssueDate < company.incorporationDate
  ) {
    errors.shareIssueDate = 'Share issue date cannot be before the incorporation date.';
  }

  if (!data.shareType) errors.shareType = 'Select the type of shares.';

  if (!isPositiveInteger(data.totalSharesIssued)) {
    errors.totalSharesIssued = 'Enter the total shares issued as a whole number greater than zero.';
  }

  const value = toNumber(data.shareValue);
  if (!(value > 0)) errors.shareValue = 'Enter a share value greater than zero.';

  if (!data.issueReason) errors.issueReason = 'Select the reason for the issue.';
  return errors;
}

export function validateShareholder(data = {}) {
  const errors = {};
  const name = String(data.fullName || '').trim();
  const address = String(data.address || '').trim();
  const phone = String(data.phone || '').trim();
  const email = String(data.email || '').trim();

  if (!isValidName(data.fullName)) {
    if (!name) errors.fullName = 'Enter the shareholder name.';
    else if (String(data.fullName).trim() !== String(data.fullName)) errors.fullName = 'Name cannot have leading or trailing spaces.';
    else errors.fullName = 'Use English or Tamil letters only, with appropriate spaces.';
  }
  if (!isValidNic(data.nicOrPassport)) {
    errors.nicOrPassport = 'Enter exactly 12 digits, or 9 digits followed by V or X.';
  }
  if (!isValidAddress(data.address)) {
    if (!address) errors.address = 'Enter the shareholder address.';
    else if (String(data.address).trim() !== String(data.address)) errors.address = 'Address cannot have leading or trailing spaces.';
    else if (address.length < 5) errors.address = 'Address must contain at least 5 characters.';
    else errors.address = 'Address contains unsupported characters.';
  }
  if (!phone && !email) errors.phone = 'Enter a phone number or an email address.';
  if (phone && !isValidPhone(phone)) errors.phone = 'Enter exactly 10 digits starting with 07, for example 0771234567.';
  if (email && !isValidEmail(email)) errors.email = 'Enter a valid email address with a valid domain.';
  return errors;
}

export function validateAllocation(data = {}, context = {}) {
  const errors = {};
  const { shareholders = [], allocations = [], shareIssue = {}, ignoreId = null } = context;

  if (!data.shareholderId) errors.shareholderId = 'Select a shareholder.';
  else if (!shareholders.some((row) => row.id === data.shareholderId)) {
    errors.shareholderId = 'Selected shareholder is no longer on this notice.';
  }

  if (!isPositiveInteger(data.sharesAllocated)) {
    errors.sharesAllocated = 'Enter the number of shares as a whole number greater than zero.';
  }

  if (!data.shareType) errors.shareType = 'Select the share type.';

  dateNotFuture(data.allocationDate, 'Allocation date', errors, 'allocationDate');
  if (
    data.allocationDate
    && shareIssue?.shareIssueDate
    && isValidIsoDate(data.allocationDate)
    && data.allocationDate < shareIssue.shareIssueDate
  ) {
    errors.allocationDate = 'Allocation date cannot be before the share issue date.';
  }

  const issued = toNumber(shareIssue?.totalSharesIssued);
  if (issued > 0 && isPositiveInteger(data.sharesAllocated)) {
    const others = allocations.filter((row) => row.id !== ignoreId);
    const nextTotal = sumAllocatedShares(others) + Number(data.sharesAllocated);
    if (nextTotal > issued) {
      errors.sharesAllocated = `Allocation exceeds the issue. ${issued - sumAllocatedShares(others)} share(s) remain.`;
    }
  }

  return errors;
}

export function validateCapital(previousStatedCapital) {
  const errors = {};
  if (previousStatedCapital === '' || previousStatedCapital === null || previousStatedCapital === undefined) {
    errors.previousStatedCapital = 'Enter the previous stated capital. Use 0 if none.';
  } else if (!Number.isFinite(Number(previousStatedCapital)) || Number(previousStatedCapital) < 0) {
    errors.previousStatedCapital = 'Previous stated capital cannot be negative.';
  }
  return errors;
}

export function validateDocumentFile(file, category) {
  const errors = {};
  if (!category) errors.category = 'Select the document category.';
  if (!file) {
    errors.file = 'Choose a file to upload.';
    return errors;
  }
  const allowedMimeTypes = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
  };
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!allowedMimeTypes[file.type] || !['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
    errors.file = 'Upload only PDF, JPG, JPEG, or PNG files.';
  }
  if (file.size <= 0) errors.file = 'The selected file is empty.';
  if (file.size > 10 * 1024 * 1024) errors.file = 'File must be 10 MB or smaller.';
  return errors;
}

export async function validateDocumentFileContent(file, category) {
  const errors = validateDocumentFile(file, category);
  if (hasErrors(errors)) return errors;
  try {
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const hex = Array.from(bytes).map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const pdf = hex.startsWith('25504446');
    const jpeg = hex.startsWith('ffd8ff');
    const png = hex.startsWith('89504e470d0a1a0a');
    if ((ext === 'pdf' && !pdf) || (['jpg', 'jpeg'].includes(ext) && !jpeg) || (ext === 'png' && !png)) {
      errors.file = 'The selected file is unreadable or does not match its extension.';
    }
  } catch {
    errors.file = 'The selected file could not be read.';
  }
  return errors;
}

export function companyComplete(company) {
  return company && !hasErrors(validateCompany(company));
}

export function issueComplete(issue, company) {
  return issue && !hasErrors(validateShareIssue(issue, company));
}

export function shareholdersComplete(shareholders = []) {
  return shareholders.length > 0 && shareholders.every((row) => !hasErrors(validateShareholder(row)));
}

export function allocationsComplete(allocations = [], shareholders = [], shareIssue = {}) {
  if (!allocations.length || !issueComplete(shareIssue)) return false;
  const issued = toNumber(shareIssue.totalSharesIssued);
  if (sumAllocatedShares(allocations) > issued) return false;
  return allocations.every((row) => !hasErrors(validateAllocation(row, {
    shareholders,
    allocations,
    shareIssue,
    ignoreId: row.id,
  })));
}

export function capitalComplete(capital, shareIssue) {
  if (!capital || !issueComplete(shareIssue)) return false;
  return !hasErrors(validateCapital(capital.previousStatedCapital));
}

export function documentsComplete(documents = []) {
  const categories = new Set(documents.map((doc) => doc.category));
  return REQUIRED_DOCUMENT_CATEGORIES.every((item) => categories.has(item));
}
