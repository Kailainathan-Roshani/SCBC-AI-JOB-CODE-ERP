export const FORM13_STEPS = [
  { number: 1, key: "company-details", label: "Company Details" },
  { number: 2, key: "address-change", label: "Address Change" },
  { number: 3, key: "director-secretary", label: "Director / Secretary" },
  { number: 4, key: "presenter", label: "Presenter" },
  { number: 5, key: "documents", label: "Documents" },
  { number: 6, key: "review-submit", label: "Review & Submit" },
];

export const FORM13_COMPANY_TYPES = ["Private Ltd", "Public Ltd", "PLC"];

export const SIGNATORY_POSITIONS = ["Director", "Company Secretary"];

export const AUTHORIZED_SIGNATORIES = ["Director", "Secretary"];

export const PRESENTER_RELATIONSHIPS = [
  "Director",
  "Secretary",
  "Authorized Agent",
  "Attorney",
];

export const FORM13_DOCUMENT_SLOTS = [
  {
    key: "boardResolution",
    label: "Board Resolution Copy",
    required: true,
    icon: "BR",
    hint: "Signed board resolution approving the change of registered office address.",
  },
  {
    key: "signatoryNic",
    label: "Signing Director/Secretary NIC Copy",
    required: true,
    icon: "ID",
    hint: "Clear copy of the National Identity Card of the signing officer.",
  },
  {
    key: "addressProof",
    label: "New Address Proof",
    required: true,
    icon: "AP",
    hint: "Utility bill, lease agreement, or deed confirming the new office address.",
  },
  {
    key: "otherDocuments",
    label: "Other Supporting Documents",
    required: false,
    icon: "OT",
    hint: "Any optional additional supporting documentation.",
  },
];

export const MAX_FORM13_FILE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_FORM13_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
export const ALLOWED_FORM13_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

/**
 * Returns today's date as YYYY-MM-DD in local time.
 */
export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Adds N working days (Mon-Fri) to a YYYY-MM-DD date string using UTC arithmetic
 * so timezone shifts never distort calendar dates.
 */
export function addWorkingDays(dateStr, workingDays = 5) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const current = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(current.getTime())) return "";

  let added = 0;
  while (added < workingDays) {
    current.setUTCDate(current.getUTCDate() + 1);
    const day = current.getUTCDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return current.toISOString().slice(0, 10);
}

export function validateForm13Step1(formData = {}) {
  const errors = {};
  if (!formData.companyRegNo?.trim()) {
    errors.companyRegNo = "Company Registration Number is required.";
  }
  if (!formData.companyName?.trim()) {
    errors.companyName = "Company Name is required.";
  }
  return errors;
}

export function validateForm13Step2(formData = {}) {
  const errors = {};
  if (!formData.newOfficeAddress?.trim()) {
    errors.newOfficeAddress = "New Registered Office Address is required.";
  }
  if (!formData.effectiveDate?.trim()) {
    errors.effectiveDate = "Effective Date of Change is required.";
  } else if (formData.boardResolutionDate?.trim()) {
    const minEffectiveDate = addWorkingDays(formData.boardResolutionDate.trim(), 5);
    if (minEffectiveDate && formData.effectiveDate.trim() < minEffectiveDate) {
      errors.effectiveDate = `Effective Date must be at least 5 working days after the Board Resolution Date (earliest: ${minEffectiveDate}).`;
    }
  }
  return errors;
}

export function validateForm13Step3() {
  return {};
}

export function validateForm13Step4(formData = {}) {
  const errors = {};
  const email = formData.presenterEmail?.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.presenterEmail = "Enter a valid email address.";
  }
  return errors;
}

export function validateForm13Step5(documents = {}) {
  const errors = {};
  for (const slot of FORM13_DOCUMENT_SLOTS) {
    if (slot.required && !documents?.[slot.key]?.url) {
      errors[slot.key] = `${slot.label} is required.`;
    }
  }
  return errors;
}

export function validateForm13Step6(formData = {}, documents = {}) {
  const errors = {
    ...validateForm13Step1(formData),
    ...validateForm13Step2(formData),
    ...validateForm13Step4(formData),
    ...validateForm13Step5(documents),
  };

  if (!formData.declarationAccepted) {
    errors.declarationAccepted =
      "You must accept the declaration before submitting.";
  }
  return errors;
}

export function validateStepByNumber(stepNumber, formData = {}, documents = {}) {
  switch (stepNumber) {
    case 1:
      return validateForm13Step1(formData);
    case 2:
      return validateForm13Step2(formData);
    case 3:
      return validateForm13Step3(formData);
    case 4:
      return validateForm13Step4(formData);
    case 5:
      return validateForm13Step5(documents);
    case 6:
      return validateForm13Step6(formData, documents);
    default:
      return {};
  }
}

export function getIncompletePriorStep(targetStep, formData = {}, documents = {}) {
  for (let step = 1; step < targetStep; step += 1) {
    const stepErrors = validateStepByNumber(step, formData, documents);
    if (Object.keys(stepErrors).length > 0) {
      return { step, errors: stepErrors };
    }
  }
  return null;
}
