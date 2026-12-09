import {
  ALLOWED_FILES, DOC_LABEL, runtime, STAGE_RANK, requiredDocsFor,
} from './constants';

/* ---------- small helpers ---------- */

const pad = (n) => String(n).padStart(2, '0');
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** "PV 12345", "pv12345", "N (R) 12" -> "PV12345" (used for duplicate detection). */
export const normalizeRegNo = (v) => String(v || '').toUpperCase().replace(/[\s().\-/]/g, '');

export const isValidRegNo = (v) => new RegExp(`^(${runtime.regPrefixes.join('|')})\\d{1,8}$`).test(normalizeRegNo(v));

/** Sri Lankan numbers: 0771234567, 077 123 4567, +94 77 123 4567, 94771234567, landline 0112345678. */
export function isValidPhone(v) {
  const s = String(v || '').replace(/[\s\-()]/g, '');
  return /^(?:\+94|94|0)[1-9]\d{8}$/.test(s);
}

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

/** Old NIC: 9 digits + V/X. New NIC: 12 digits. */
export const isValidNic = (v) => /^(\d{9}[VvXx]|\d{12})$/.test(String(v || '').trim());

/** Compare company names ignoring case, punctuation and Pvt/Private, Ltd/Limited wording. */
export function normalizeName(v) {
  return String(v || '')
    .toLowerCase()
    .replace(/\bprivate\b/g, 'pvt')
    .replace(/\blimited\b/g, 'ltd')
    .replace(/[^a-z0-9]/g, '');
}

/* ---------- file validation ---------- */

const extOf = (name) => (String(name).includes('.') ? String(name).split('.').pop().toLowerCase() : '');

async function sniff(file) {
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  if (hex.startsWith('25504446')) return 'application/pdf'; // %PDF
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('89504e47')) return 'image/png';
  return null;
}

/** Returns an error message, or null when the file is acceptable. Checks extension, MIME type, size and file signature. */
export async function validateFile(file, maxMb = runtime.maxFileMb) {
  const ext = extOf(file.name);
  if (!ALLOWED_FILES[ext]) return `"${file.name}": only PDF, JPG, JPEG and PNG files are allowed.`;
  if (!ALLOWED_FILES[ext].includes(file.type)) return `"${file.name}": the file type (${file.type || 'unknown'}) does not match its extension.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > maxMb * 1024 * 1024) return `"${file.name}" is larger than the ${maxMb} MB limit.`;
  const real = await sniff(file);
  if (real !== file.type) return `"${file.name}": the file contents do not look like a real ${ext.toUpperCase()} file.`;
  return null;
}

/* ---------- application validation ---------- */

const blank = (v) => v === undefined || v === null || String(v).trim() === '';

/**
 * Validate a form/application.
 *  mode "draft"  – only checks things that are wrong if present (formats, dates, names), plus a company name.
 *  mode "filing" – also checks required fields, directors, stage-specific fields and documents.
 * `data.documents` only needs { category } for each entry.
 * Returns an object keyed by field path, e.g. { "company.regNo": "message", "directors.0.nic": "..." }.
 */
export function validateApplication(data, { mode = 'filing', today = todayStr() } = {}) {
  const e = {};
  const c = data.company;
  const n = data.nameChange;
  const r = data.roc;
  const status = data.status;
  const filing = mode === 'filing';
  const rank = STAGE_RANK[status] ?? 0;
  const req = (key, value, msg) => { if (filing && blank(value)) e[key] = msg; };

  // --- Section A
  if (blank(c.name)) e['company.name'] = 'Current company name is required.';
  if (blank(c.regNo)) req('company.regNo', c.regNo, 'Company registration number is required.');
  else if (!isValidRegNo(c.regNo)) e['company.regNo'] = `Use a format like PV 12345 (accepted prefixes: ${runtime.regPrefixes.join(', ')}).`;
  req('company.address', c.address, 'Registered address is required.');
  req('company.type', c.type, 'Select a company type.');
  if (!blank(c.secretaryPhone) && !isValidPhone(c.secretaryPhone)) e['company.secretaryPhone'] = 'Enter a valid Sri Lankan phone number, e.g. 077 123 4567 or 011 234 5678.';
  if (!blank(c.contactPhone) && !isValidPhone(c.contactPhone)) e['company.contactPhone'] = 'Enter a valid Sri Lankan phone number, e.g. 077 123 4567 or 011 234 5678.';
  if (!blank(c.contactEmail) && !isValidEmail(c.contactEmail)) e['company.contactEmail'] = 'Enter a valid email address.';

  // --- dates (all are historical events: no future dates)
  const dateFields = [
    ['company.incorporationDate', c.incorporationDate, 'Date of incorporation'],
    ['nameChange.priorApprovalDate', n.priorApprovalDate, 'ROC prior approval date'],
    ['nameChange.specialResolutionDate', n.specialResolutionDate, 'Special resolution date'],
    ['roc.submissionDate', r.submissionDate, 'ROC submission date'],
    ['roc.approvalDate', r.approvalDate, 'ROC approval date'],
    ['roc.certReceivedDate', r.certReceivedDate, 'Certificate received date'],
    ['roc.publicNoticeDate', r.publicNoticeDate, 'Public notice date'],
  ];
  const dateOk = {};
  for (const [key, val, label] of dateFields) {
    if (blank(val)) continue;
    if (!isValidDate(val)) e[key] = `${label} is not a valid date.`;
    else if (val > today) e[key] = `${label} cannot be in the future.`;
    else dateOk[key] = val;
  }
  const notBefore = (key, other, msg) => {
    if (dateOk[key] && dateOk[other] && dateOk[key] < dateOk[other] && !e[key]) e[key] = msg;
  };
  notBefore('nameChange.priorApprovalDate', 'company.incorporationDate', 'Cannot be earlier than the date of incorporation.');
  notBefore('nameChange.specialResolutionDate', 'company.incorporationDate', 'Cannot be earlier than the date of incorporation.');
  notBefore('roc.submissionDate', 'nameChange.priorApprovalDate', 'Submission cannot be earlier than the ROC prior approval date.');
  notBefore('roc.submissionDate', 'nameChange.specialResolutionDate', 'Submission cannot be earlier than the special resolution date.');
  notBefore('roc.approvalDate', 'roc.submissionDate', 'Approval cannot be earlier than the ROC submission date.');
  notBefore('roc.approvalDate', 'nameChange.priorApprovalDate', 'Approval cannot be earlier than the ROC prior approval date.');
  notBefore('roc.approvalDate', 'nameChange.specialResolutionDate', 'Approval cannot be earlier than the special resolution date.');
  notBefore('roc.certReceivedDate', 'roc.approvalDate', 'Certificate cannot be received before the approval date.');

  // --- Section B
  req('nameChange.proposed1', n.proposed1, 'Proposed new company name 1 is required.');
  req('nameChange.reason', n.reason, 'Reason for name change is required.');
  const current = normalizeName(c.name);
  const seen = new Map();
  ['proposed1', 'proposed2', 'proposed3'].forEach((k) => {
    const v = normalizeName(n[k]);
    if (!v) return;
    if (current && v === current) e[`nameChange.${k}`] = 'The proposed name must be different from the current company name.';
    else if (seen.has(v)) e[`nameChange.${k}`] = 'This name is already listed in another proposed name.';
    seen.set(v, k);
  });

  // --- Section C
  const dirs = data.directors.filter((d) => d.name.trim() || d.nic.trim() || d.address.trim() || d.phone.trim());
  if (filing && dirs.length === 0) e.directors = 'Record at least one director before final filing.';
  data.directors.forEach((d, i) => {
    const any = d.name.trim() || d.nic.trim() || d.address.trim() || d.phone.trim();
    if (!any) return;
    if (filing && blank(d.name)) e[`directors.${i}.name`] = 'Director name is required.';
    if (blank(d.nic)) { if (filing) e[`directors.${i}.nic`] = 'NIC number is required.'; }
    else if (!isValidNic(d.nic)) e[`directors.${i}.nic`] = 'NIC must be 9 digits + V/X, or 12 digits.';
    if (filing && blank(d.address)) e[`directors.${i}.address`] = 'Residential address is required.';
    if (!blank(d.phone) && !isValidPhone(d.phone)) e[`directors.${i}.phone`] = 'Enter a valid Sri Lankan phone number.';
  });

  // --- Section D formats
  if (!blank(r.filingFee) && !(Number(r.filingFee) >= 0 && Number.isFinite(Number(r.filingFee)))) e['roc.filingFee'] = 'Enter a valid amount (0 or more).';

  if (filing) {
    if (status === 'Draft') e.status = 'Choose a status other than Draft for a filing, or use "Save as Draft".';

    // stage-specific information
    if (rank >= 2) {
      req('nameChange.priorApprovalDate', n.priorApprovalDate, 'Required once prior approval is received.');
      req('nameChange.priorApprovalRef', n.priorApprovalRef, 'Required once prior approval is received.');
    }
    if (rank >= 3) req('nameChange.specialResolutionDate', n.specialResolutionDate, 'Required once the special resolution is passed.');
    if (rank >= 4) req('roc.submissionDate', r.submissionDate, `Required for status "${status}".`);
    if (status === 'Approved' || status === 'Completed') req('roc.approvalDate', r.approvalDate, `Required for status "${status}".`);
    if (status === 'Completed') {
      if (r.certReceived !== 'Yes') e['roc.certReceived'] = 'The new certificate must be marked as received before completing.';
      req('roc.certReceivedDate', r.certReceivedDate, 'Required to complete the application.');
    }
    if (status === 'Rejected') req('remarks.rejectionReason', data.remarks.rejectionReason, 'Record the rejection reason.');
    if (status === 'Resubmission Required') req('remarks.correctionDetails', data.remarks.correctionDetails, 'Record the correction details.');

    // documents required for the stage
    const have = new Set(data.documents.map((d) => d.category));
    for (const cat of requiredDocsFor(status)) {
      if (!have.has(cat)) e[`documents.${cat}`] = `Required for "${status}": ${DOC_LABEL[cat]}.`;
    }
  }
  return e;
}

/** Every key an error object holds for a form section prefix, handy for "N problems" summaries. */
export const errorCount = (errors) => Object.keys(errors).length;
