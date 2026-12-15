import {
  AUDIT_TYPE_OPTIONS,
  CHECKLIST_AREAS,
  CHECKLIST_RESULTS,
  DESIGNATION_OPTIONS,
  OPINION_OPTIONS,
  RECOMMENDATION_STATUSES,
  RISK_LEVELS,
} from '../constants/sarConstants';
import {
  MAX_INLINE_FILE_BYTES,
  MAX_TOTAL_INLINE_BYTES,
  collectInlineBytes,
} from './fileHelper';

const SOCIETY_NAME_RE = /^[A-Za-z0-9\s&.,'\-()/]+$/;
const PERSON_NAME_RE = /^[A-Za-z\s.'-]+$/;
const REG_NO_RE = /^[A-Za-z0-9\-./]{3,40}$/;
const NIC_RE = /^(?:\d{9}[VX]|\d{12})$/;
const PHONE_RE = /^(?:0\d{9}|\+94\d{9})$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIN_YEAR_RE = /^\d{4}(?:[/-]\d{2,4})?$/;
const URL_RE = /^https?:\/\/.+/i;

function isValidIsoDate(val) {
  if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const dt = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().startsWith(val);
}

function validateAttachment(att) {
  if (!att || att.mode === 'none') return '';
  if (att.mode === 'file') {
    if (!att.dataUrl) return 'Please select a file or switch attachment mode.';
    if (Number(att.fileSize) > MAX_INLINE_FILE_BYTES) {
      return 'Inline file exceeds the 150 KB Spark Free Plan limit.';
    }
  }
  if (att.mode === 'link') {
    if (!att.url || !URL_RE.test(att.url.trim())) {
      return 'Please enter a valid http:// or https:// cloud link.';
    }
  }
  if (att.mode === 'ref') {
    if (!att.refNo || !att.refNo.trim()) {
      return 'Please enter a document reference number.';
    }
  }
  return '';
}

export function validateClientInfo(clientInfo = {}) {
  const errors = {};
  const societyName = (clientInfo.societyName || '').trim();
  const registrationNo = (clientInfo.registrationNo || '').trim();
  const nicNumber = (clientInfo.nicNumber || '').trim().toUpperCase();
  const contactNumber = (clientInfo.contactNumber || '').trim();
  const email = (clientInfo.email || '').trim();
  const address = (clientInfo.address || '').trim();
  const contactPerson = (clientInfo.contactPerson || '').trim();
  const designation = (clientInfo.designation || '').trim();

  if (!societyName || societyName.length < 2 || societyName.length > 150) {
    errors.societyName = 'Society Name is required (2–150 characters).';
  } else if (!SOCIETY_NAME_RE.test(societyName) || !/[A-Za-z0-9]{2,}/.test(societyName)) {
    errors.societyName = 'Society Name contains unsupported characters.';
  }

  if (!registrationNo || !REG_NO_RE.test(registrationNo)) {
    errors.registrationNo = 'Registration No. must be 3–40 characters (alphanumeric, -, ., /).';
  }

  if (!nicNumber || !NIC_RE.test(nicNumber)) {
    errors.nicNumber = 'NIC must be 9 digits + V/X or 12 digits (e.g., 901234567V or 199012345678).';
  }

  if (!contactNumber || !PHONE_RE.test(contactNumber)) {
    errors.contactNumber = 'Enter a valid phone: 07XXXXXXXX, 0XXXXXXXXX, or +94XXXXXXXXX.';
  }

  if (!email || !EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!address || address.length < 5 || address.length > 250) {
    errors.address = 'Address is required (5–250 characters).';
  }

  if (!contactPerson || contactPerson.length < 2 || contactPerson.length > 100) {
    errors.contactPerson = 'Contact Person is required (2–100 characters).';
  } else if (!PERSON_NAME_RE.test(contactPerson) || !/[A-Za-z]{2,}/.test(contactPerson)) {
    errors.contactPerson = 'Contact Person must contain valid name characters.';
  }

  if (!DESIGNATION_OPTIONS.includes(designation)) {
    errors.designation = 'Select a valid designation.';
  }

  return errors;
}

export function validateAuditRequest(auditRequest = {}) {
  const errors = {};
  const auditType = (auditRequest.auditType || '').trim();
  const periodFrom = (auditRequest.periodFrom || '').trim();
  const periodTo = (auditRequest.periodTo || '').trim();
  const financialYear = (auditRequest.financialYear || '').trim();
  const description = (auditRequest.description || '').trim();

  if (!AUDIT_TYPE_OPTIONS.includes(auditType)) {
    errors.auditType = 'Select a valid Audit Type.';
  }

  if (!isValidIsoDate(periodFrom)) {
    errors.periodFrom = 'Audit Period From must be a valid date.';
  }

  if (!isValidIsoDate(periodTo)) {
    errors.periodTo = 'Audit Period To must be a valid date.';
  } else if (isValidIsoDate(periodFrom) && periodTo < periodFrom) {
    errors.periodTo = 'Audit Period To must be on or after Audit Period From.';
  }

  if (!financialYear || !FIN_YEAR_RE.test(financialYear)) {
    errors.financialYear = 'Financial Year is required (e.g., 2024/2025 or 2025).';
  }

  if (!description || description.length < 10 || description.length > 1500) {
    errors.description = 'Audit Description is required (10–1500 characters).';
  }

  const docErr = validateAttachment(auditRequest.supportingDoc);
  if (docErr) errors.supportingDoc = docErr;

  return errors;
}

export function validateChecklist(checklist = []) {
  const errors = { _list: '', rows: {} };
  if (!Array.isArray(checklist) || checklist.length === 0) {
    errors._list = 'At least one Audit Checklist item is required.';
    return errors;
  }

  checklist.forEach((row, idx) => {
    const rowErr = {};
    const area = (row.auditArea || '').trim();
    const question = (row.auditQuestion || '').trim();
    const result = (row.auditResult || '').trim();
    const remarks = (row.remarks || '').trim();

    if (!CHECKLIST_AREAS.includes(area)) {
      rowErr.auditArea = 'Select a valid Audit Area.';
    }
    if (!question || question.length < 5 || question.length > 400) {
      rowErr.auditQuestion = 'Audit Question is required (5–400 characters).';
    }
    if (!CHECKLIST_RESULTS.includes(result)) {
      rowErr.auditResult = 'Select a valid Audit Result.';
    }
    if (
      (result === 'Unsatisfactory' || result === 'Needs Improvement') &&
      remarks.length < 3
    ) {
      rowErr.remarks = 'Remarks are required when result is Unsatisfactory or Needs Improvement.';
    }
    const evErr = validateAttachment(row.evidence);
    if (evErr) rowErr.evidence = evErr;

    if (Object.keys(rowErr).length > 0) {
      errors.rows[row.id || idx] = rowErr;
    }
  });

  return errors;
}

export function validateObservations(observations = []) {
  const errors = { _list: '', rows: {} };
  if (!Array.isArray(observations) || observations.length === 0) {
    errors._list = 'At least one Audit Observation is required.';
    return errors;
  }

  observations.forEach((row, idx) => {
    const rowErr = {};
    const title = (row.title || '').trim();
    const description = (row.description || '').trim();
    const riskLevel = (row.riskLevel || '').trim();
    const rawImpact = String(row.financialImpact ?? '').trim();
    const impactNum = Number(rawImpact);
    const managementComment = (row.managementComment || '').trim();
    const recommendation = (row.recommendation || '').trim();

    if (!title || title.length < 3 || title.length > 150) {
      rowErr.title = 'Observation Title is required (3–150 characters).';
    }
    if (!description || description.length < 10 || description.length > 1500) {
      rowErr.description = 'Observation Description is required (10–1500 characters).';
    }
    if (!RISK_LEVELS.includes(riskLevel)) {
      rowErr.riskLevel = 'Select a valid Risk Level.';
    }
    if (rawImpact === '' || Number.isNaN(impactNum) || impactNum < 0) {
      rowErr.financialImpact = 'Financial Impact (LKR) must be a number >= 0.';
    }
    if (!managementComment || managementComment.length < 2) {
      rowErr.managementComment = 'Management Comment is required.';
    }
    if (!recommendation || recommendation.length < 5 || recommendation.length > 1000) {
      rowErr.recommendation = 'Recommendation is required (5–1000 characters).';
    }
    const evErr = validateAttachment(row.evidence);
    if (evErr) rowErr.evidence = evErr;

    if (Object.keys(rowErr).length > 0) {
      errors.rows[row.id || idx] = rowErr;
    }
  });

  return errors;
}

export function validateRecommendations(recommendations = [], auditRequest = {}) {
  const errors = { _list: '', rows: {} };
  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    errors._list = 'At least one Recommendation is required.';
    return errors;
  }

  const periodFrom = (auditRequest.periodFrom || '').trim();

  recommendations.forEach((row, idx) => {
    const rowErr = {};
    const rec = (row.recommendation || '').trim();
    const person = (row.responsiblePerson || '').trim();
    const designation = (row.designation || '').trim();
    const targetDate = (row.targetDate || '').trim();
    const status = (row.status || '').trim();

    if (!rec || rec.length < 5 || rec.length > 1000) {
      rowErr.recommendation = 'Recommendation is required (5–1000 characters).';
    }
    if (!person || person.length < 2 || person.length > 100) {
      rowErr.responsiblePerson = 'Responsible Person is required (2–100 characters).';
    } else if (!PERSON_NAME_RE.test(person) || !/[A-Za-z]{2,}/.test(person)) {
      rowErr.responsiblePerson = 'Responsible Person must contain valid name characters.';
    }
    if (!DESIGNATION_OPTIONS.includes(designation)) {
      rowErr.designation = 'Select a valid Designation.';
    }
    if (!isValidIsoDate(targetDate)) {
      rowErr.targetDate = 'Target Completion Date must be a valid date.';
    } else if (isValidIsoDate(periodFrom) && targetDate < periodFrom) {
      rowErr.targetDate = `Target Date must be on or after Audit Period From (${periodFrom}).`;
    }
    if (!RECOMMENDATION_STATUSES.includes(status)) {
      rowErr.status = 'Select a valid Status.';
    }

    if (Object.keys(rowErr).length > 0) {
      errors.rows[row.id || idx] = rowErr;
    }
  });

  return errors;
}

export function validateFinalReport(finalReport = {}) {
  const errors = {};
  const overallOpinion = (finalReport.overallOpinion || '').trim();
  const basisForOpinion = (finalReport.basisForOpinion || '').trim();
  const auditSummary = (finalReport.auditSummary || '').trim();
  const conclusion = (finalReport.conclusion || '').trim();
  const auditorComments = (finalReport.auditorComments || '').trim();
  const auditorName = (finalReport.auditorName || '').trim();
  const membershipNo = (finalReport.membershipNo || '').trim();

  if (!OPINION_OPTIONS.includes(overallOpinion)) {
    errors.overallOpinion = 'Select a valid Overall Opinion.';
  }
  if (!basisForOpinion || basisForOpinion.length < 10 || basisForOpinion.length > 1500) {
    errors.basisForOpinion = 'Basis for Opinion is required (10–1500 characters).';
  }
  if (!auditSummary || auditSummary.length < 15 || auditSummary.length > 2500) {
    errors.auditSummary = 'Audit Summary is required (15–2500 characters).';
  }
  if (!conclusion || conclusion.length < 10 || conclusion.length > 2000) {
    errors.conclusion = 'Conclusion is required (10–2000 characters).';
  }
  if (!auditorComments || auditorComments.length < 5 || auditorComments.length > 1500) {
    errors.auditorComments = 'Auditor Comments are required (5–1500 characters).';
  }
  if (!auditorName || auditorName.length < 2 || auditorName.length > 100) {
    errors.auditorName = 'Auditor Name is required (2–100 characters).';
  } else if (!PERSON_NAME_RE.test(auditorName) || !/[A-Za-z]{2,}/.test(auditorName)) {
    errors.auditorName = 'Auditor Name must contain valid name characters.';
  }
  if (!membershipNo || membershipNo.length < 2 || membershipNo.length > 40) {
    errors.membershipNo = 'Membership No. is required (2–40 characters).';
  }

  return errors;
}

export function validateDocuments(report) {
  const errors = { _total: '', rows: {} };
  const totalBytes = collectInlineBytes(report);
  if (totalBytes > MAX_TOTAL_INLINE_BYTES) {
    errors._total = 'Total inline attachments exceed the 650 KB Spark Free Plan limit. Use free cloud links or remove a file.';
  }
  (report.documents || []).forEach((item, idx) => {
    const err = validateAttachment(item.attachment);
    if (err) {
      errors.rows[item.categoryKey || idx] = err;
    }
  });
  return errors;
}

function hasRowErrors(obj) {
  return Boolean(obj._list || Object.keys(obj.rows || {}).length > 0);
}

export function validateSection(sectionIndex, report) {
  switch (sectionIndex) {
    case 0: {
      const e = validateClientInfo(report.clientInfo);
      return { valid: Object.keys(e).length === 0, errors: e };
    }
    case 1: {
      const e = validateAuditRequest(report.auditRequest);
      return { valid: Object.keys(e).length === 0, errors: e };
    }
    case 2: {
      const e = validateChecklist(report.checklist);
      return { valid: !hasRowErrors(e), errors: e };
    }
    case 3: {
      const e = validateObservations(report.observations);
      return { valid: !hasRowErrors(e), errors: e };
    }
    case 4: {
      const e = validateRecommendations(report.recommendations, report.auditRequest);
      return { valid: !hasRowErrors(e), errors: e };
    }
    case 5: {
      const e = validateFinalReport(report.finalReport);
      return { valid: Object.keys(e).length === 0, errors: e };
    }
    case 6: {
      const e = validateDocuments(report);
      return { valid: !e._total && Object.keys(e.rows || {}).length === 0, errors: e };
    }
    default:
      return { valid: true, errors: {} };
  }
}

export function getSectionStatuses(report) {
  return [0, 1, 2, 3, 4, 5, 6].map((idx) => validateSection(idx, report));
}

export function validateForSubmission(report) {
  const statuses = getSectionStatuses(report);
  // Sections 1–6 (indices 0..5) are mandatory; Section 7 (index 6) must not exceed free-plan limits if provided
  const firstInvalidRequired = statuses.slice(0, 6).findIndex((s) => !s.valid);
  const docsStatus = statuses[6];
  return {
    allRequiredValid: firstInvalidRequired === -1 && docsStatus.valid,
    firstInvalidIndex: firstInvalidRequired !== -1 ? firstInvalidRequired : docsStatus.valid ? -1 : 6,
    statuses,
  };
}

export function computeTotalFinancialImpact(observations = []) {
  return observations.reduce((sum, row) => {
    const num = Number(row.financialImpact);
    return sum + (Number.isFinite(num) && num >= 0 ? num : 0);
  }, 0);
}
