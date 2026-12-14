export const isValidEmail = (email) =>
  !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

export const isValidPhone = (phone) =>
  !phone || /^[+\d\s\-()]{6,22}$/.test(String(phone).trim());

export const validateFields = (values, rules) => {
  const errors = {};
  Object.entries(rules).forEach(([field, rule]) => {
    const val = values[field];
    const str = typeof val === 'string' ? val.trim() : val;

    if (rule.required && (str === undefined || str === null || str === '')) {
      errors[field] = rule.message || 'This field is required.';
      return;
    }
    if (rule.email && str && !isValidEmail(str)) {
      errors[field] = 'Enter a valid email address.';
      return;
    }
    if (rule.phone && str && !isValidPhone(str)) {
      errors[field] = 'Enter a valid contact phone number.';
      return;
    }
    if (rule.positiveNumber && str !== '' && str !== undefined) {
      const num = Number(str);
      if (!Number.isFinite(num) || num <= 0) {
        errors[field] = 'Must be a number greater than zero.';
      }
    }
    if (rule.minLength && typeof str === 'string' && str.length > 0 && str.length < rule.minLength) {
      errors[field] = `Must be at least ${rule.minLength} characters.`;
    }
  });
  return errors;
};

