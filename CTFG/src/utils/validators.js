const NIC_PATTERN = /^(?:\d{12}|\d{9}[vVxX])$/;
const PHONE_PATTERN = /^07\d{8}$/;
const POSTAL_CODE_PATTERN = /^\d{5}$/;
const EMAIL_PATTERN = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;
const NAME_PATTERN = /^[\p{Script=Latin}\p{Script=Tamil}]+(?: +[\p{Script=Latin}\p{Script=Tamil}]+)*$/u;
const COMPANY_NAME_PATTERN = /^[\p{Script=Latin}\p{Script=Tamil}0-9&.,'’()/-]+(?: +[\p{Script=Latin}\p{Script=Tamil}0-9&.,'’()/-]+)*$/u;
const ADDRESS_PATTERN = /^[\p{Script=Latin}\p{Script=Tamil}0-9 ,.'’#&()\-/]+$/u;

export const normalizeSpaces = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
export const normalizeNic = (nic) => String(nic ?? '').toUpperCase();
export const normalizeEmail = (email) => String(email ?? '').toLowerCase();
export const normalizePhone = (phone) => String(phone ?? '');

export const isValidNic = (nic) => NIC_PATTERN.test(normalizeNic(nic));
export const isValidPhone = (phone) => !phone || PHONE_PATTERN.test(normalizePhone(phone));
export const isValidEmail = (email) => !email || (String(email) === String(email).trim() && EMAIL_PATTERN.test(normalizeEmail(email)));
export const isValidName = (name, { company = false } = {}) => {
  const value = String(name ?? '');
  return value === value.trim() && (company ? COMPANY_NAME_PATTERN : NAME_PATTERN).test(value);
};
export const isValidAddress = (address) => {
  const value = String(address ?? '');
  return value.trim().length >= 5 && value === value.trim() && ADDRESS_PATTERN.test(value);
};
export const isValidPostalCode = (code) => POSTAL_CODE_PATTERN.test(String(code ?? ''));
export const isValidPassword = (password) =>
  typeof password === 'string' && password.length >= 8 &&
  /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

export const isValidDate = (value) => {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const [year, month, day] = String(value).split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

const validateRule = (value, rule, field, values) => {
  const str = typeof value === 'string' ? value : value;
  const present = str !== undefined && str !== null && String(str).trim() !== '';
  const key = field.toLowerCase();
  const fail = (message) => message;

  if (rule.required && !present) return rule.message || 'This field is required.';
  if (!present) return null;
  if ((rule.email || key.includes('email')) && !isValidEmail(str)) return fail('Enter a valid email address with a valid domain and no spaces.');
  if ((rule.phone || key.includes('phone')) && !isValidPhone(str)) return fail('Enter a 10-digit Sri Lankan mobile number starting with 07.');
  if ((rule.nic || key === 'nicnumber') && !isValidNic(str)) return fail('Enter a valid NIC: 12 digits or 9 digits followed by V or X.');
  if (rule.nicOrRegistration) {
    const isRegistration = /^[A-Za-z0-9][A-Za-z0-9/-]{3,39}$/.test(String(str));
    if (values.customerType === 'Individual' ? !isValidNic(str) : !isValidNic(str) && !isRegistration) {
      return fail(values.customerType === 'Individual'
        ? 'Enter a valid NIC: 12 digits or 9 digits followed by V or X.'
        : 'Enter a valid NIC or business registration number.');
    }
  }
  if ((rule.name || ['fullname', 'beneficiaryname', 'applicantname'].includes(key)) && !isValidName(str, { company: rule.companyName || values.customerType === 'Corporate' })) {
    return fail('Use English or Tamil letters and spaces only; remove leading or trailing spaces.');
  }
  if ((rule.companyName || key === 'companyname') && !isValidName(str, { company: true })) {
    return fail('Enter a valid company name using letters, numbers, spaces, and basic punctuation.');
  }
  if ((rule.address || key.includes('address')) && !isValidAddress(str)) {
    return fail('Enter an address of at least 5 characters using letters, numbers, spaces, or basic punctuation.');
  }
  if ((rule.postalCode || key === 'postalcode') && !isValidPostalCode(str)) return fail('Enter a 5-digit Sri Lankan postal code.');
  if ((rule.date || key.includes('date') || key === 'dob') && !isValidDate(str)) return fail('Enter a valid date.');
  if ((rule.dateOfBirth || key === 'dateofbirth' || key === 'dob') && isValidDate(str) && new Date(`${str}T00:00:00`) > new Date(new Date().toDateString())) {
    return fail('Date of birth cannot be in the future.');
  }
  const afterField = rule.afterField || (key === 'expirydate' ? (values.applicationDate ? 'applicationDate' : 'issueDate') : null);
  if (afterField && values[afterField] && isValidDate(str) && isValidDate(values[afterField]) && str <= values[afterField]) {
    return fail('This date must be later than the related start date.');
  }
  if (rule.password && !isValidPassword(String(str))) return fail('Use at least 8 characters with uppercase, lowercase, a number, and a special character.');
  if (rule.dropdown && !rule.options?.includes(str)) return fail('Select a valid option.');
  if (rule.positiveNumber) {
    const num = Number(str);
    if (!Number.isFinite(num) || num <= 0) return fail('Must be a number greater than zero.');
  }
  if (rule.minLength && typeof str === 'string' && str.length < rule.minLength) return fail(`Must be at least ${rule.minLength} characters.`);
  return null;
};

export const validateFields = (values, rules) => {
  const errors = {};
  const allRules = { ...rules };
  Object.keys(values).forEach((field) => {
    const key = field.toLowerCase();
    if (key === 'nicnumber') allRules[field] = { ...allRules[field], nic: true };
    else if (['nicorregno', 'applicantnicorreg'].includes(key)) {
      allRules[field] = { ...allRules[field], nicOrRegistration: true };
    }
    if (key === 'postalcode') allRules[field] = { ...allRules[field], postalCode: true };
    if (key.includes('address')) allRules[field] = { ...allRules[field], address: true };
    if (key.includes('date') || key === 'dob') allRules[field] = { ...allRules[field], date: true };
    if (['email', 'phone', 'alternatephone'].includes(key)) {
      allRules[field] = { ...allRules[field], [key === 'email' ? 'email' : 'phone']: true };
    }
    if (['fullname', 'beneficiaryname', 'applicantname'].includes(key)) {
      allRules[field] = { ...allRules[field], name: true };
    }
  });
  Object.entries(allRules).forEach(([field, rule]) => {
    const error = validateRule(values[field], rule, field, values);
    if (error) errors[field] = error;
  });
  return errors;
};

