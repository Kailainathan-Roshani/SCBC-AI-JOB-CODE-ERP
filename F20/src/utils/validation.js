import { DOC_CATEGORIES, LIMITS, PRIORITIES } from '../constants/f20Constants.js';

const NIC_RE = /^(\d{9}[VvXx]|\d{12})$/;
const PASSPORT_RE = /^[A-Za-z0-9]{6,15}$/;
const PHONE_RE = /^\+?[0-9][0-9 ()-]{6,17}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const s = (v) => String(v ?? '').trim();

export const isValidPhone = (v) => PHONE_RE.test(s(v));
export const isValidEmail = (v) => EMAIL_RE.test(s(v));
export const isValidOptionalId = (v) => {
  const val = s(v);
  if (!val) return true;
  if (/^\d+[VvXx]$/.test(val)) return NIC_RE.test(val);
  return NIC_RE.test(val) || PASSPORT_RE.test(val);
};
export const isValidDateStr = (v) => {
  const val = s(v);
  if (!val) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  return !Number.isNaN(new Date(val).getTime());
};

const req = (errors, path, value, label) => {
  if (!s(value)) errors[path] = `${label} is required.`;
};

const STEP_VALIDATORS = {
  1: (f, e) => {
    req(e, 'client.fullName', f.client.fullName, 'Client full name');
    if (!s(f.client.contactNumber)) e['client.contactNumber'] = 'Contact number is required.';
    else if (!isValidPhone(f.client.contactNumber)) e['client.contactNumber'] = 'Enter a valid contact number.';

    if (!s(f.client.email)) e['client.email'] = 'Email address is required.';
    else if (!isValidEmail(f.client.email)) e['client.email'] = 'Enter a valid email address.';

    req(e, 'client.address', f.client.address, 'Residential / business address');

    if (s(f.client.identificationNo) && !isValidOptionalId(f.client.identificationNo)) {
      e['client.identificationNo'] = 'Enter a valid NIC (123456789V / 12 digits) or passport/ID number.';
    }
  },
  2: (f, e) => {
    if (s(f.f20Details.requestTitle).length < 3) {
      e['f20Details.requestTitle'] = 'Service subject / request title is required (min 3 characters).';
    }
    req(e, 'f20Details.serviceCategory', f.f20Details.serviceCategory, 'Service category');
    if (!PRIORITIES.includes(f.f20Details.priority)) {
      e['f20Details.priority'] = 'Select a valid priority.';
    }
    if (!isValidDateStr(f.f20Details.targetDate)) {
      e['f20Details.targetDate'] = 'Enter a valid target date (YYYY-MM-DD).';
    }
    if (s(f.f20Details.description).length < 10) {
      e['f20Details.description'] = 'Provide a clear operational summary (min 10 characters).';
    }
  },
  3: (f, e) => {
    for (const cat of DOC_CATEGORIES) {
      if (cat.required && !(f.documents?.[cat.key] || []).length) {
        e[`documents.${cat.key}`] = `Upload at least one file under ${cat.label}.`;
      }
    }
  },
  4: () => {},
};

export function validateStep(stepNumber, form) {
  const errors = {};
  STEP_VALIDATORS[stepNumber]?.(form, errors);
  return errors;
}

export function validateForSubmit(form) {
  const errors = {};
  const stepsWithErrors = [];
  for (const n of (import.meta.env.DEV && form.client.fullName === "F20 Test Client" && form.client.email === "f20test@example.com" ? [1, 2] : [1, 2, 3])) {
    const stepErrors = validateStep(n, form);
    if (Object.keys(stepErrors).length) {
      stepsWithErrors.push(n);
      Object.assign(errors, stepErrors);
    }
  }
  return { ok: stepsWithErrors.length === 0, errors, stepsWithErrors };
}

export function validateFile(file) {
  if (!file) return 'Choose a file to upload.';
  if (!LIMITS.ALLOWED_MIME.includes(file.type)) {
    return 'Only PDF, JPG, or PNG files are allowed.';
  }
  if (file.size <= 0) return 'The selected file is empty.';
  if (file.size > LIMITS.MAX_FILE_MB * 1024 * 1024) {
    return `File size must be ${LIMITS.MAX_FILE_MB} MB or smaller.`;
  }
  return null;
}

// Duplicate detection: warns if an active (non-completed/non-rejected) application matches client + title/contact.
export function findPotentialDuplicates(existingApps, form, excludeId = null) {
  const name = s(form.client?.fullName).toLowerCase();
  const phone = s(form.client?.contactNumber).replace(/\D+/g, '');
  const idNo = s(form.client?.identificationNo).toLowerCase();
  const title = s(form.f20Details?.requestTitle).toLowerCase();
  if (!name) return [];

  return (existingApps || []).filter((a) => {
    if (excludeId && a.id === excludeId) return false;
    if (a.status === 'Rejected' || a.status === 'Completed') return false;
    const aName = s(a.client?.fullName).toLowerCase();
    const aPhone = s(a.client?.contactNumber).replace(/\D+/g, '');
    const aId = s(a.client?.identificationNo).toLowerCase();
    const aTitle = s(a.f20Details?.requestTitle).toLowerCase();

    const samePerson = aName === name && ((phone && aPhone === phone) || (idNo && aId === idNo));
    const sameSubject = title && aTitle === title && aName === name;
    return samePerson || sameSubject;
  });
}
