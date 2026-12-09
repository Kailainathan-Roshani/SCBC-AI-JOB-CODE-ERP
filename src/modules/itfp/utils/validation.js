import { ITFP_DEFAULT_CONFIG } from '../config/itfpConfig.js';
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from '../constants/itfpConstants.js';

export function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
}

export function validateNIC(nic) {
  const normalized = String(nic || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, normalized, message: 'NIC number is required.' };
  }
  if (/^\d{9}[VX]$/.test(normalized) || /^\d{12}$/.test(normalized)) {
    return { valid: true, normalized, message: '' };
  }
  return {
    valid: false,
    normalized,
    message: 'NIC must be 9 digits + V/X (old) or 12 digits (new).',
  };
}

export function validateTIN(tin, patternStr = ITFP_DEFAULT_CONFIG.tinPattern) {
  const normalized = String(tin || '').trim();
  if (!normalized) {
    return { valid: false, normalized, message: 'TIN number is required.' };
  }
  let regex;
  try {
    regex = new RegExp(patternStr || ITFP_DEFAULT_CONFIG.tinPattern);
  } catch {
    regex = /^\d{9}$/;
  }
  if (regex.test(normalized)) {
    return { valid: true, normalized, message: '' };
  }
  return {
    valid: false,
    normalized,
    message: 'TIN must be a valid 9-digit number.',
  };
}

export function validateEmail(email) {
  const v = String(email || '').trim();
  if (!v) return { valid: true, message: '' };
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  return { valid: ok, message: ok ? '' : 'Enter a valid email address.' };
}

export function validatePhone(phone) {
  const v = String(phone || '').trim();
  if (!v) return { valid: true, message: '' };
  const ok = /^[0-9+\-\s()]{7,18}$/.test(v);
  return { valid: ok, message: ok ? '' : 'Enter a valid phone number.' };
}

export function validateMoneyInput(raw, { required = false, label = 'Amount' } = {}) {
  const str = String(raw ?? '').replace(/,/g, '').trim();
  if (!str) {
    return required
      ? { valid: false, value: 0, message: `${label} is required.` }
      : { valid: true, value: 0, message: '' };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    return {
      valid: false,
      value: 0,
      message: `${label} must be a non-negative amount (max 2 decimals).`,
    };
  }
  const value = Number(str);
  if (!Number.isFinite(value) || value < 0) {
    return { valid: false, value: 0, message: `${label} cannot be negative.` };
  }
  return { valid: true, value, message: '' };
}

export function toNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : 0;
  const cleaned = String(v ?? '').replace(/,/g, '').trim();
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function money(n) {
  const safe = Number.isFinite(Number(n)) ? Number(n) : 0;
  return (Math.round(safe * 100) / 100).toFixed(2);
}

export const INCOME_KEYS = [
  'basic',
  'transport',
  'attendance',
  'otherAllow',
  'bonus',
  'incentives',
  'otherIncome',
];

export function emptyEmployer() {
  return {
    id: `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    employerName: '',
    employerTIN: '',
    designation: '',
    employmentPeriod: 'Full Year',
    startDate: '',
    endDate: '',
    epfNumber: '',
    basic: '',
    transport: '',
    attendance: '',
    otherAllow: '',
    bonus: '',
    incentives: '',
    otherIncome: '',
    employeeEPF: '',
    employerETF: '',
  };
}

export function sumEmployerIncome(emp) {
  return INCOME_KEYS.reduce((sum, key) => sum + Math.round(toNumber(emp?.[key]) * 100), 0) / 100;
}

export function validateEmploymentRecord(emp, tinPattern) {
  const errs = {};
  if (!sanitizeText(emp.employerName)) {
    errs.employerName = 'Employer name is required.';
  }
  if (emp.employerTIN && emp.employerTIN.trim()) {
    const tinCheck = validateTIN(emp.employerTIN, tinPattern);
    if (!tinCheck.valid) errs.employerTIN = tinCheck.message;
  }
  if (emp.startDate && emp.endDate && emp.startDate > emp.endDate) {
    errs.endDate = 'End date cannot be earlier than start date.';
  }
  if (emp.employmentPeriod === 'Partial Year' && (!emp.startDate || !emp.endDate)) {
    errs.employmentPeriod = 'Partial Year requires start and end dates.';
  }
  if (emp.employmentPeriod === 'Full Year' && emp.startDate && emp.endDate) {
    const days = (new Date(emp.endDate) - new Date(emp.startDate)) / (1000 * 60 * 60 * 24);
    if (days >= 0 && days < 330) {
      errs.employmentPeriod = 'Dates span less than a full year; select Partial Year or verify dates.';
    }
  }
  return errs;
}

export function validateStep(step, form, docs = [], settings = {}, taxRules = null) {
  const errors = {};
  const tinPattern = settings?.tinPattern || ITFP_DEFAULT_CONFIG.tinPattern;

  if (step === 0) {
    if (!sanitizeText(form.fullName)) errors.fullName = 'Full name is required.';
    const nicCheck = validateNIC(form.nic);
    if (!nicCheck.valid) errors.nic = nicCheck.message;
    const tinCheck = validateTIN(form.tin, tinPattern);
    if (!tinCheck.valid) errors.tin = tinCheck.message;
    if (!form.assessmentYear) errors.assessmentYear = 'Assessment year is required.';
    const emailCheck = validateEmail(form.email);
    if (!emailCheck.valid) errors.email = emailCheck.message;
    const phoneCheck = validatePhone(form.phone);
    if (!phoneCheck.valid) errors.phone = phoneCheck.message;
  }

  if (step === 1) {
    const employers = Array.isArray(form.employers) ? form.employers : [];
    if (!employers.length) {
      errors.employers = 'At least one employer record is required.';
    } else {
      employers.forEach((emp, idx) => {
        const empErrs = validateEmploymentRecord(emp, tinPattern);
        Object.entries(empErrs).forEach(([field, msg]) => {
          errors[`employers.${idx}.${field}`] = msg;
        });
      });
    }
  }

  if (step === 2) {
    const employers = Array.isArray(form.employers) ? form.employers : [];
    let anyPositive = false;
    employers.forEach((emp, idx) => {
      INCOME_KEYS.forEach((key) => {
        const res = validateMoneyInput(emp[key], { label: key });
        if (!res.valid) errors[`employers.${idx}.${key}`] = res.message;
        if (res.value > 0) anyPositive = true;
      });
    });
    if (!anyPositive) {
      errors.income = 'Enter at least one employment income figure before proceeding.';
    }
  }

  if (step === 3) {
    const employers = Array.isArray(form.employers) ? form.employers : [];
    employers.forEach((emp, idx) => {
      const epfRes = validateMoneyInput(emp.employeeEPF, { label: 'Employee EPF' });
      if (!epfRes.valid) errors[`employers.${idx}.employeeEPF`] = epfRes.message;
      const etfRes = validateMoneyInput(emp.employerETF, { label: 'Employer ETF' });
      if (!etfRes.valid) errors[`employers.${idx}.employerETF`] = etfRes.message;
    });
    const otherDed = validateMoneyInput(form.otherDeductions, { label: 'Other Deductions' });
    if (!otherDed.valid) errors.otherDeductions = otherDed.message;
    if (taxRules?.maxOtherDeductions !== null && taxRules?.maxOtherDeductions !== undefined) {
      if (otherDed.value > Number(taxRules.maxOtherDeductions)) {
        errors.otherDeductions = `Cannot exceed permitted limit of LKR ${Number(taxRules.maxOtherDeductions).toLocaleString()}.`;
      }
    }
    const otherInc = validateMoneyInput(form.otherAssessable, { label: 'Other Assessable Income' });
    if (!otherInc.valid) errors.otherAssessable = otherInc.message;
  }

  if (step === 4) {
    const apitRes = validateMoneyInput(form.apit, { label: 'APIT Deducted' });
    if (!apitRes.valid) errors.apit = apitRes.message;
    const creditsRes = validateMoneyInput(form.credits, { label: 'Tax Credits' });
    if (!creditsRes.valid) errors.credits = creditsRes.message;
  }

  if (step === 5 || step === 6) {
    const t10Required = settings?.t10Mandatory !== false;
    const hasT10 = docs.some((d) => d.category === 'T10');
    if (t10Required && !hasT10) {
      errors.documents = 'T10 Certificate is mandatory before completing this filing.';
    }
  }

  return errors;
}

export function validateUploadFile(file, maxFileSize = MAX_FILE_SIZE) {
  if (!file) return { valid: false, message: 'No file selected.' };
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return { valid: false, message: 'Only PDF, JPG, and PNG files are allowed.' };
  }
  const limit = Number(maxFileSize) > 0 ? Number(maxFileSize) : MAX_FILE_SIZE;
  if (file.size > limit) {
    return {
      valid: false,
      message: `File exceeds maximum allowed size (${(limit / (1024 * 1024)).toFixed(1)} MB).`,
    };
  }
  return { valid: true, message: '' };
}

export function makeFilingKey(tin, assessmentYear) {
  const cleanTin = String(tin || '').trim();
  const cleanAy = String(assessmentYear || '').trim().replace(/\//g, '-');
  return `${cleanTin}__${cleanAy}`;
}
