export const AUDIT_TYPES = [
  'Cash & Bank',
  'Sales & Income',
  'Purchases',
  'Expenses',
  'Assets',
  'Inventory',
  'Payroll',
  'General Internal Audit',
];

export const CHECKLIST_RESULTS = [
  'Satisfactory',
  'Unsatisfactory',
  'Needs Improvement',
  'Not Applicable',
];

export const RISK_LEVELS = ['High', 'Medium', 'Low'];

export const RECOMMENDATION_STATUSES = ['Pending', 'In Progress', 'Completed'];

export const AUDIT_OPINIONS = [
  'Satisfactory',
  'Satisfactory with Improvements',
  'Unsatisfactory',
];

export const REQUEST_STATUSES = ['Pending', 'In Progress', 'Completed', 'Rejected'];

const NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,99}$/;
// Sri Lankan NIC: Old (9 digits + V/X) or New (12 digits starting with 19/20 or general 12 digits)
const OLD_NIC_REGEX = /^[0-9]{9}[VX]$/;
const NEW_NIC_REGEX = /^[0-9]{12}$/;
// Sri Lankan Phone: 07XXXXXXXX, 0XXXXXXXXX (10 digits), or +94XXXXXXXXX / 94XXXXXXXXX
const PHONE_REGEX = /^(?:\+?94|0)(?:7[01245678][0-9]{7}|[1-9][0-9]{8})$/;
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const REG_NO_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s\-/.]{2,39}$/;
const URL_REGEX = /^https?:\/\/.+/i;

export function normalizePhone(raw) {
  return String(raw || '').replace(/[\s\-()]/g, '');
}

export function normalizeNic(raw) {
  return String(raw || '').trim().toUpperCase();
}

export function isValidNic(raw) {
  const nic = normalizeNic(raw);
  return OLD_NIC_REGEX.test(nic) || NEW_NIC_REGEX.test(nic);
}

export function isValidPhone(raw) {
  const cleaned = normalizePhone(raw);
  return PHONE_REGEX.test(cleaned);
}

export function isValidUrlOrRef(text) {
  const val = String(text || '').trim();
  if (!val) return true;
  if (val.startsWith('http://') || val.startsWith('https://')) {
    return URL_REGEX.test(val);
  }
  return val.length >= 3 && val.length <= 200;
}

export function validateClientInfo(clientInfo) {
  const errors = {};
  const name = String(clientInfo.clientName || '').trim();
  const nic = normalizeNic(clientInfo.nicNumber);
  const phone = String(clientInfo.contactNumber || '').trim();
  const email = String(clientInfo.emailAddress || '').trim();
  const address = String(clientInfo.address || '').trim();

  if (!name) {
    errors.clientName = 'Client Name is required.';
  } else if (name.length < 2 || name.length > 100) {
    errors.clientName = 'Client Name must be between 2 and 100 characters.';
  } else if (!NAME_REGEX.test(name)) {
    errors.clientName = 'Enter a valid name (letters, spaces, dots, apostrophes, or hyphens only).';
  }

  if (!nic) {
    errors.nicNumber = 'NIC Number is required.';
  } else if (!isValidNic(nic)) {
    errors.nicNumber = 'Enter a valid Sri Lankan NIC (e.g., 951234567V or 199512345678).';
  }

  if (!phone) {
    errors.contactNumber = 'Contact Number is required.';
  } else if (!isValidPhone(phone)) {
    errors.contactNumber = 'Enter a valid phone number (e.g., 0771234567, 0112345678, or +94771234567).';
  }

  if (!email) {
    errors.emailAddress = 'Email Address is required.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.emailAddress = 'Enter a valid email address (e.g., name@company.lk).';
  }

  if (!address) {
    errors.address = 'Address is required.';
  } else if (address.length < 5 || address.length > 250) {
    errors.address = 'Address must be between 5 and 250 characters.';
  }

  return errors;
}

export function validateAuditRequest(auditRequest) {
  const errors = {};
  const companyName = String(auditRequest.companyName || '').trim();
  const regNo = String(auditRequest.registrationNumber || '').trim();
  const companyAddress = String(auditRequest.companyAddress || '').trim();
  const auditType = String(auditRequest.auditType || '').trim();
  const from = String(auditRequest.auditPeriodFrom || '').trim();
  const to = String(auditRequest.auditPeriodTo || '').trim();
  const desc = String(auditRequest.auditDescription || '').trim();

  if (!companyName) {
    errors.companyName = 'Company Name is required.';
  } else if (companyName.length < 2 || companyName.length > 150) {
    errors.companyName = 'Company Name must be between 2 and 150 characters.';
  }

  if (!regNo) {
    errors.registrationNumber = 'Registration Number is required.';
  } else if (!REG_NO_REGEX.test(regNo)) {
    errors.registrationNumber = 'Enter a valid Registration Number (3–40 chars: letters, numbers, -, /, .).';
  }

  if (!companyAddress) {
    errors.companyAddress = 'Company Address is required.';
  } else if (companyAddress.length < 5 || companyAddress.length > 250) {
    errors.companyAddress = 'Company Address must be between 5 and 250 characters.';
  }

  if (!auditType || !AUDIT_TYPES.includes(auditType)) {
    errors.auditType = 'Please select a valid Audit Type.';
  }

  if (!from) {
    errors.auditPeriodFrom = 'Audit Period From date is required.';
  }

  if (!to) {
    errors.auditPeriodTo = 'Audit Period To date is required.';
  } else if (from && to < from) {
    errors.auditPeriodTo = 'Audit Period To date cannot be earlier than Audit Period From date.';
  }

  if (!desc) {
    errors.auditDescription = 'Audit Description is required.';
  } else if (desc.length < 10 || desc.length > 1500) {
    errors.auditDescription = 'Audit Description must be between 10 and 1500 characters.';
  }

  return errors;
}

export function validateAuditChecklist(checklist) {
  const items = Array.isArray(checklist) ? checklist : [];
  const itemErrors = [];
  let hasAnyError = false;

  if (items.length === 0) {
    return { listError: 'Add at least one Audit Checklist item.', items: [] };
  }

  items.forEach((item) => {
    const err = {};
    const area = String(item.auditArea || '').trim();
    const question = String(item.auditQuestion || '').trim();
    const result = String(item.auditResult || '').trim();
    const remarks = String(item.remarks || '').trim();
    const evidenceText = String(item.evidence?.text || '').trim();

    if (!area) {
      err.auditArea = 'Audit Area is required.';
    } else if (area.length < 2 || area.length > 120) {
      err.auditArea = 'Audit Area must be 2–120 characters.';
    }

    if (!question) {
      err.auditQuestion = 'Audit Question is required.';
    } else if (question.length < 5 || question.length > 400) {
      err.auditQuestion = 'Audit Question must be 5–400 characters.';
    }

    if (!result || !CHECKLIST_RESULTS.includes(result)) {
      err.auditResult = 'Select a valid Audit Result.';
    }

    if ((result === 'Unsatisfactory' || result === 'Needs Improvement') && !remarks) {
      err.remarks = 'Remarks are required when result is Unsatisfactory or Needs Improvement.';
    } else if (remarks && remarks.length < 3) {
      err.remarks = 'Remarks must be at least 3 characters.';
    } else if (remarks.length > 600) {
      err.remarks = 'Remarks cannot exceed 600 characters.';
    }

    if (evidenceText && !isValidUrlOrRef(evidenceText)) {
      err.evidence = 'Enter a valid URL (http:// or https://) or a reference note (3–200 chars).';
    }

    if (Object.keys(err).length > 0) hasAnyError = true;
    itemErrors.push(err);
  });

  return hasAnyError ? { items: itemErrors } : {};
}

export function validateAuditFindings(findings) {
  const items = Array.isArray(findings) ? findings : [];
  const itemErrors = [];
  let hasAnyError = false;

  if (items.length === 0) {
    return { listError: 'Add at least one Audit Finding.', items: [] };
  }

  items.forEach((item) => {
    const err = {};
    const title = String(item.findingTitle || '').trim();
    const desc = String(item.findingDescription || '').trim();
    const risk = String(item.riskLevel || '').trim();
    const impactRaw = item.financialImpactLkr;
    const evidenceText = String(item.evidence?.text || '').trim();

    if (!title) {
      err.findingTitle = 'Finding Title is required.';
    } else if (title.length < 3 || title.length > 150) {
      err.findingTitle = 'Finding Title must be 3–150 characters.';
    }

    if (!desc) {
      err.findingDescription = 'Finding Description is required.';
    } else if (desc.length < 10 || desc.length > 1500) {
      err.findingDescription = 'Finding Description must be 10–1500 characters.';
    }

    if (!risk || !RISK_LEVELS.includes(risk)) {
      err.riskLevel = 'Select a Risk Level (High, Medium, or Low).';
    }

    if (impactRaw === '' || impactRaw === null || impactRaw === undefined) {
      err.financialImpactLkr = 'Financial Impact (LKR) is required (enter 0 if none).';
    } else {
      const num = Number(impactRaw);
      if (Number.isNaN(num) || num < 0) {
        err.financialImpactLkr = 'Financial Impact must be a valid non-negative amount in LKR.';
      } else if (num > 999999999999) {
        err.financialImpactLkr = 'Financial Impact value is too large.';
      }
    }

    if (evidenceText && !isValidUrlOrRef(evidenceText)) {
      err.evidence = 'Enter a valid URL (http:// or https://) or a reference note (3–200 chars).';
    }

    if (Object.keys(err).length > 0) hasAnyError = true;
    itemErrors.push(err);
  });

  return hasAnyError ? { items: itemErrors } : {};
}

export function validateRecommendations(recommendations, auditPeriodFrom = '') {
  const items = Array.isArray(recommendations) ? recommendations : [];
  const itemErrors = [];
  let hasAnyError = false;

  if (items.length === 0) {
    return { listError: 'Add at least one Recommendation.', items: [] };
  }

  items.forEach((item) => {
    const err = {};
    const rec = String(item.recommendation || '').trim();
    const person = String(item.responsiblePerson || '').trim();
    const date = String(item.targetCompletionDate || '').trim();
    const status = String(item.status || '').trim();

    if (!rec) {
      err.recommendation = 'Recommendation is required.';
    } else if (rec.length < 5 || rec.length > 1000) {
      err.recommendation = 'Recommendation must be 5–1000 characters.';
    }

    if (!person) {
      err.responsiblePerson = 'Responsible Person is required.';
    } else if (!NAME_REGEX.test(person)) {
      err.responsiblePerson = 'Enter a valid person name (2–100 letters/spaces).';
    }

    if (!date) {
      err.targetCompletionDate = 'Target Completion Date is required.';
    } else if (auditPeriodFrom && date < auditPeriodFrom) {
      err.targetCompletionDate = 'Target date cannot be earlier than the audit start period.';
    }

    if (!status || !RECOMMENDATION_STATUSES.includes(status)) {
      err.status = 'Select a valid status (Pending, In Progress, or Completed).';
    }

    if (Object.keys(err).length > 0) hasAnyError = true;
    itemErrors.push(err);
  });

  return hasAnyError ? { items: itemErrors } : {};
}

export function validateFinalReport(finalReport) {
  const errors = {};
  const summary = String(finalReport.auditSummary || '').trim();
  const opinion = String(finalReport.overallAuditOpinion || '').trim();
  const conclusion = String(finalReport.conclusion || '').trim();
  const comments = String(finalReport.auditorComments || '').trim();

  if (!summary) {
    errors.auditSummary = 'Audit Summary is required.';
  } else if (summary.length < 15 || summary.length > 2500) {
    errors.auditSummary = 'Audit Summary must be 15–2500 characters.';
  }

  if (!opinion || !AUDIT_OPINIONS.includes(opinion)) {
    errors.overallAuditOpinion = 'Select an Overall Audit Opinion.';
  }

  if (!conclusion) {
    errors.conclusion = 'Conclusion is required.';
  } else if (conclusion.length < 10 || conclusion.length > 2000) {
    errors.conclusion = 'Conclusion must be 10–2000 characters.';
  }

  if (!comments) {
    errors.auditorComments = 'Auditor Comments are required.';
  } else if (comments.length < 5 || comments.length > 1500) {
    errors.auditorComments = 'Auditor Comments must be 5–1500 characters.';
  }

  return errors;
}

export function validateAllSections(record) {
  const clientInfo = validateClientInfo(record.clientInfo);
  const auditRequest = validateAuditRequest(record.auditRequest);
  const auditChecklist = validateAuditChecklist(record.auditChecklist);
  const auditFindings = validateAuditFindings(record.auditFindings);
  const recommendations = validateRecommendations(
    record.recommendations,
    record.auditRequest?.auditPeriodFrom
  );
  const finalReport = validateFinalReport(record.finalReport);

  const sectionErrors = {
    clientInfo,
    auditRequest,
    auditChecklist,
    auditFindings,
    recommendations,
    finalReport,
  };

  const isValid =
    Object.keys(clientInfo).length === 0 &&
    Object.keys(auditRequest).length === 0 &&
    Object.keys(auditChecklist).length === 0 &&
    Object.keys(auditFindings).length === 0 &&
    Object.keys(recommendations).length === 0 &&
    Object.keys(finalReport).length === 0;

  return { isValid, sectionErrors };
}

export function formatLkr(value) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return 'LKR 0.00';
  return `LKR ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
