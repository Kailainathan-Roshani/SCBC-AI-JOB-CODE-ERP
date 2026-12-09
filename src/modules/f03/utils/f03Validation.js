import {
  ALLOWED_TRANSITIONS,
  F03_WORKFLOW_CONFIG,
  ROLES,
  SENSITIVE_STATUSES,
} from './f03Constants.js';

export function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
}

export function normalizeRegNumber(reg) {
  return sanitizeText(reg).toUpperCase().replace(/\s+/g, ' ');
}

export function regNumberKey(reg) {
  return normalizeRegNumber(reg).replace(/[^A-Z0-9_-]/g, '_');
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
  const ok = /^[0-9+\-\s()]{7,20}$/.test(v);
  return { valid: ok, message: ok ? '' : 'Phone number must be 7–20 digits/characters (+, -, spaces allowed).' };
}

export function validateDateStr(dateStr, { label = 'Date', allowFuture = true } = {}) {
  const v = String(dateStr || '').trim();
  if (!v) return { valid: true, message: '' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    return { valid: false, message: `${label} must be in YYYY-MM-DD format.` };
  }
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    return { valid: false, message: `${label} is invalid.` };
  }
  if (!allowFuture) {
    const today = new Date().toISOString().slice(0, 10);
    if (v > today) {
      return { valid: false, message: `${label} cannot be in the future.` };
    }
  }
  return { valid: true, message: '' };
}

export function validateMoneyInput(raw, { label = 'Amount' } = {}) {
  const str = String(raw ?? '').replace(/,/g, '').trim();
  if (!str) return { valid: true, value: 0, message: '' };
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    return { valid: false, value: 0, message: `${label} must be a non-negative monetary amount.` };
  }
  const value = Number(str);
  if (!Number.isFinite(value) || value < 0) {
    return { valid: false, value: 0, message: `${label} cannot be negative.` };
  }
  return { valid: true, value, message: '' };
}

export function emptyDirector() {
  return {
    id: `dir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    directorName: '',
    nicOrPassport: '',
    contactNumber: '',
    email: '',
    remarks: '',
  };
}

export function validateCompanyDetails(company = {}, { isDraft = false } = {}) {
  const errors = {};
  if (!sanitizeText(company.companyName)) {
    errors.companyName = 'Existing Company Name is required.';
  }
  if (!normalizeRegNumber(company.registrationNumber)) {
    errors.registrationNumber = 'Company Registration Number is required.';
  }
  if (company.dateOfIncorporation) {
    const dCheck = validateDateStr(company.dateOfIncorporation, {
      label: 'Date of Incorporation',
      allowFuture: false,
    });
    if (!dCheck.valid) errors.dateOfIncorporation = dCheck.message;
  }
  if (!isDraft && !sanitizeText(company.registeredOfficeAddress)) {
    errors.registeredOfficeAddress = 'Registered Office Address is required.';
  }
  const phoneCheck = validatePhone(company.secretaryContactNumber);
  if (!phoneCheck.valid) errors.secretaryContactNumber = phoneCheck.message;

  const emailCheck = validateEmail(company.secretaryEmail);
  if (!emailCheck.valid) errors.secretaryEmail = emailCheck.message;

  return errors;
}

export function validateProposedNames(proposed = {}, { isDraft = false } = {}) {
  const errors = {};
  const n1 = sanitizeText(proposed.proposedName1);
  const n2 = sanitizeText(proposed.proposedName2);
  const n3 = sanitizeText(proposed.proposedName3);

  if (!isDraft && !n1 && !n2 && !n3) {
    errors.proposedName1 = 'Enter at least one proposed company name.';
  }
  const nonEmpty = [n1, n2, n3].filter(Boolean).map((n) => n.toUpperCase());
  if (new Set(nonEmpty).size !== nonEmpty.length) {
    errors.proposedName2 = 'Proposed company names must be distinct.';
  }
  return errors;
}

export function validatePriorApproval(prior = {}, targetStatus = 'Draft') {
  const errors = {};
  if (prior.priorApprovalDate) {
    const dCheck = validateDateStr(prior.priorApprovalDate, { label: 'Prior Approval Date' });
    if (!dCheck.valid) errors.priorApprovalDate = dCheck.message;
  }

  const claimingReceived =
    prior.priorApprovalStatus === 'Prior approval received' ||
    targetStatus === 'Prior Approval Received';

  if (claimingReceived) {
    if (prior.priorApprovalRequired === 'No') {
      errors.priorApprovalStatus = 'Prior Approval Required is set to No; cannot mark as Prior approval received.';
    }
    if (!sanitizeText(prior.priorApprovalRefNumber) && !prior.priorApprovalDate) {
      errors.priorApprovalRefNumber = 'Confirm Prior Approval Reference Number or Approval Date before marking received.';
    }
    if (!sanitizeText(prior.approvedProposedName)) {
      errors.approvedProposedName = 'Specify the Approved Proposed Company Name.';
    }
  }

  if (
    targetStatus === 'Special Resolution Passed' &&
    prior.priorApprovalRequired === 'Yes' &&
    prior.priorApprovalStatus !== 'Prior approval received'
  ) {
    errors.priorApprovalStatus = 'Prior ROC Approval must be received before passing Special Resolution when Prior Approval is required.';
  }

  return errors;
}

export function validateSpecialResolution(sr = {}, docs = [], { isDraft = false, targetStatus = 'Draft', config = F03_WORKFLOW_CONFIG } = {}) {
  const errors = {};
  if (sr.resolutionDate) {
    const dCheck = validateDateStr(sr.resolutionDate, { label: 'Resolution Date' });
    if (!dCheck.valid) errors.resolutionDate = dCheck.message;
  }
  if (sr.specialResolutionPassed === 'Yes' && !sr.resolutionDate) {
    errors.resolutionDate = 'Resolution Date is required when Special Resolution Passed is Yes.';
  }

  if (!isDraft && (targetStatus === 'Special Resolution Passed' || targetStatus === 'Submitted to ROC' || targetStatus === 'Completed')) {
    if (sr.specialResolutionPassed !== 'Yes') {
      errors.specialResolutionPassed = 'Special Resolution Passed must be confirmed as Yes.';
    }
    if (config.requireSpecialResolutionDoc && !docs.some((d) => d.category === 'Special Resolution')) {
      errors.specialResolutionDoc = 'Special Resolution document upload is required for this stage.';
    }
  }
  return errors;
}

export function validateDirectors(directors = [], { isDraft = false } = {}) {
  const errors = {};
  if (!isDraft && (!Array.isArray(directors) || directors.length === 0)) {
    errors.directors = 'At least one director record is required.';
    return errors;
  }

  (directors || []).forEach((dir, idx) => {
    const hasAny =
      sanitizeText(dir.directorName) ||
      sanitizeText(dir.nicOrPassport) ||
      sanitizeText(dir.contactNumber) ||
      sanitizeText(dir.email);

    if (!isDraft || hasAny) {
      if (!sanitizeText(dir.directorName)) {
        errors[`directors.${idx}.directorName`] = 'Director Full Name is required.';
      }
      if (!sanitizeText(dir.nicOrPassport)) {
        errors[`directors.${idx}.nicOrPassport`] = 'Director NIC / Identification Number is required.';
      }
    }
    const phoneCheck = validatePhone(dir.contactNumber);
    if (!phoneCheck.valid) errors[`directors.${idx}.contactNumber`] = phoneCheck.message;

    const emailCheck = validateEmail(dir.email);
    if (!emailCheck.valid) errors[`directors.${idx}.email`] = emailCheck.message;
  });

  return errors;
}

export function validateRocSubmission(roc = {}, docs = [], { targetStatus = 'Draft', config = F03_WORKFLOW_CONFIG } = {}) {
  const errors = {};
  if (roc.rocSubmissionDate) {
    const dCheck = validateDateStr(roc.rocSubmissionDate, { label: 'ROC Submission Date' });
    if (!dCheck.valid) errors.rocSubmissionDate = dCheck.message;
  }
  if (targetStatus === 'Submitted to ROC') {
    if (roc.submittedToRoc !== 'Yes') {
      errors.submittedToRoc = 'Staff must confirm Submitted to ROC = Yes.';
    }
    if (!roc.rocSubmissionDate) {
      errors.rocSubmissionDate = 'ROC Submission Date is required.';
    }
    if (!sanitizeText(roc.rocReferenceNumber)) {
      errors.rocReferenceNumber = 'ROC Reference Number is required.';
    }
    if (config.requireForm03ForSubmission && !docs.some((d) => d.category === 'Form 03')) {
      errors.form03Doc = 'Form 03 document upload is required for ROC submission.';
    }
  }
  return errors;
}

export function validatePayment(payment = {}) {
  const errors = {};
  const moneyCheck = validateMoneyInput(payment.paymentAmount, { label: 'Payment Amount' });
  if (!moneyCheck.valid) errors.paymentAmount = moneyCheck.message;
  if (payment.paymentDate) {
    const dCheck = validateDateStr(payment.paymentDate, { label: 'Payment Date' });
    if (!dCheck.valid) errors.paymentDate = dCheck.message;
  }
  if (payment.paymentStatus === 'Paid' && payment.paymentRequired === 'Yes') {
    if (moneyCheck.value <= 0) {
      errors.paymentAmount = 'Enter the paid amount when Payment Status is Paid.';
    }
    if (!payment.paymentDate) {
      errors.paymentDate = 'Payment Date is required when Payment Status is Paid.';
    }
  }
  return errors;
}

export function validateApprovalAndCompletion(approval = {}, docs = [], { targetStatus = 'Draft', config = F03_WORKFLOW_CONFIG } = {}) {
  const errors = {};
  if (approval.approvalDate) {
    const dCheck = validateDateStr(approval.approvalDate, { label: 'Approval Date' });
    if (!dCheck.valid) errors.approvalDate = dCheck.message;
  }
  if (approval.publicNoticeDate) {
    const dCheck = validateDateStr(approval.publicNoticeDate, { label: 'Public Notice Date' });
    if (!dCheck.valid) errors.publicNoticeDate = dCheck.message;
  }
  if (targetStatus === 'Approved' || targetStatus === 'Completed') {
    if (!sanitizeText(approval.approvedCompanyName)) {
      errors.approvedCompanyName = 'Approved Company Name is required.';
    }
    if (!approval.approvalDate) {
      errors.approvalDate = 'Approval Date is required.';
    }
  }
  if (targetStatus === 'Completed') {
    if (config.requireNewCertificateForCompletion && !docs.some((d) => d.category === 'New Company Certificate')) {
      errors.newCertDoc = 'New Company Certificate upload is required before marking Completed.';
    }
    if (approval.publicNoticeRequired === 'Yes' && !approval.publicNoticeDate) {
      errors.publicNoticeDate = 'Public Notice Date is required when Public Notice is required.';
    }
  }
  return errors;
}

export function validateStatusTransition(fromStatus, toStatus, { app, docs = [], remark = '', role = ROLES.STAFF, config = F03_WORKFLOW_CONFIG } = {}) {
  if (fromStatus === toStatus) return { valid: true, errors: {} };

  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    return {
      valid: false,
      errors: {
        status: `Transition from "${fromStatus}" to "${toStatus}" is not allowed in the workflow.`,
      },
    };
  }

  if (SENSITIVE_STATUSES.includes(toStatus) && role !== ROLES.ADMIN) {
    return {
      valid: false,
      errors: {
        status: `Only an Admin can change application status to "${toStatus}".`,
      },
    };
  }

  if ((toStatus === 'Rejected' || toStatus === 'Resubmission Required') && !sanitizeText(remark)) {
    return {
      valid: false,
      errors: {
        remark: `A remark explaining the reason is required when marking "${toStatus}".`,
      },
    };
  }

  const mergedErrors = {
    ...validateCompanyDetails(app?.companyDetails, { isDraft: false }),
    ...validateProposedNames(app?.proposedNames, { isDraft: false }),
    ...validateDirectors(app?.directors, { isDraft: false }),
    ...validatePriorApproval(app?.priorApproval, toStatus),
    ...validateSpecialResolution(app?.specialResolution, docs, { isDraft: false, targetStatus: toStatus, config }),
    ...validateRocSubmission(app?.rocSubmission, docs, { targetStatus: toStatus, config }),
    ...validatePayment(app?.paymentDetails),
    ...validateApprovalAndCompletion(app?.approvalDetails, docs, { targetStatus: toStatus, config }),
  };

  return {
    valid: Object.keys(mergedErrors).length === 0,
    errors: mergedErrors,
  };
}

export function validateF03UploadFile(file, maxBytes = F03_WORKFLOW_CONFIG.maxFileSizeBytes) {
  if (!file) return { valid: false, message: 'No file selected.' };
  if (!F03_WORKFLOW_CONFIG.allowedFileTypes.includes(file.type)) {
    return { valid: false, message: 'Only PDF, JPG, JPEG, and PNG files are allowed.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      message: `File size exceeds the ${(maxBytes / (1024 * 1024)).toFixed(1)} MB limit.`,
    };
  }
  return { valid: true, message: '' };
}
