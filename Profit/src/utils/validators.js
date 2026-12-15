import { roundMoney } from './formatters';

export function isBlank(val) {
  return val === null || val === undefined || String(val).trim() === '';
}

export function validatePositiveNumber(val, label) {
  if (isBlank(val)) return `${label} is required.`;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) {
    return `${label} must be greater than zero.`;
  }
  return null;
}

export function validateNonNegativeNumber(val, label) {
  if (isBlank(val)) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    return `${label} cannot be negative.`;
  }
  return null;
}

export function validateEmail(val) {
  if (isBlank(val)) return 'Email Address is required.';
  const value = String(val);
  const [local] = value.split('@');
  const pattern = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
  if (
    !pattern.test(value) ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..')
  ) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateOptionalEmail(val) {
  return isBlank(val) ? null : validateEmail(val);
}

export function validateNic(val, label = 'NIC Number') {
  if (isBlank(val)) return `${label} is required.`;
  return /^(?:\d{12}|\d{9}[vVxX])$/.test(String(val))
    ? null
    : `${label} must be 12 digits or 9 digits followed by V or X.`;
}

export function validatePhone(val, { required = false, label = 'Phone Number' } = {}) {
  if (isBlank(val)) return required ? `${label} is required.` : null;
  return /^07\d{8}$/.test(String(val))
    ? null
    : `${label} must contain exactly 10 digits and start with 07.`;
}

export function validateName(val, label = 'Name') {
  if (isBlank(val)) return `${label} is required.`;
  const value = String(val);
  if (
    value !== value.trim() ||
    !/^\p{L}[\p{L}\p{M}]*(?:[ '\u2019-]\p{L}[\p{L}\p{M}]*)*$/u.test(value)
  ) {
    return `${label} may contain English or Tamil letters, spaces, apostrophes, or hyphens only.`;
  }
  return null;
}

export function validateCompanyName(val) {
  if (isBlank(val)) return 'Company Name is required.';
  const value = String(val);
  if (
    value !== value.trim() ||
    !/^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} .,'&()-]*[\p{L}\p{M}\p{N}.])?$/u.test(value)
  ) {
    return 'Company Name contains unsupported characters.';
  }
  return null;
}

export function validateAddress(val, label = 'Address') {
  if (isBlank(val)) return `${label} is required.`;
  const value = String(val).trim();
  if (value.length < 5) return `${label} must be at least 5 characters.`;
  if (!/^[\p{L}\p{M}\p{N} ,.'#()/-]+$/u.test(value)) {
    return `${label} may contain letters, numbers, commas, and basic punctuation only.`;
  }
  return null;
}

export function validateDate(val, label = 'Date', { noFuture = false } = {}) {
  if (isBlank(val)) return `${label} is required.`;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(val));
  if (!match) return `${label} must be a valid date.`;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return `${label} must be a valid date.`;
  }
  if (noFuture) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date > today) return `${label} cannot be in the future.`;
  }
  return null;
}

export function validateOptionalDate(val, label = 'Date', options = {}) {
  return isBlank(val) ? null : validateDate(val, label, options);
}

export function validatePostalCode(val, label = 'Postal Code') {
  if (isBlank(val)) return `${label} is required.`;
  return /^\d{5}$/.test(String(val)) ? null : `${label} must contain exactly 5 digits.`;
}

export function validatePassword(val, label = 'Password') {
  if (isBlank(val)) return `${label} is required.`;
  const value = String(val);
  if (value.length < 8) return `${label} must be at least 8 characters.`;
  if (!/[A-Z]/.test(value)) return `${label} must include an uppercase letter.`;
  if (!/[a-z]/.test(value)) return `${label} must include a lowercase letter.`;
  if (!/\d/.test(value)) return `${label} must include a number.`;
  if (!/[^A-Za-z0-9]/.test(value)) return `${label} must include a special character.`;
  return null;
}

export function validateSelection(val, options, label) {
  if (isBlank(val)) return `${label} is required.`;
  const values = options.map((option) =>
    typeof option === 'object' && option !== null ? option.value : option
  );
  return values.some((option) => String(option) === String(val))
    ? null
    : `Please select a valid ${label.toLowerCase()}.`;
}

export function calculateTradeTotals({ quantity, unitPrice, discount = 0, taxRate = 0 }) {
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(unitPrice) || 0);
  const disc = Math.max(0, Number(discount) || 0);
  const taxPct = Math.max(0, Number(taxRate) || 0);

  const subtotal = roundMoney(qty * price);
  const effectiveDiscount = roundMoney(Math.min(disc, subtotal));
  const taxableBase = roundMoney(Math.max(0, subtotal - effectiveDiscount));
  const taxAmount = roundMoney(taxableBase * (taxPct / 100));
  const totalAmount = roundMoney(taxableBase + taxAmount);

  return {
    subtotal,
    discount: effectiveDiscount,
    taxableBase,
    taxAmount,
    totalAmount,
  };
}
