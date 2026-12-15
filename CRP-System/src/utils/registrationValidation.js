export const DOCUMENT_CARDS = [
  { key: "directorNic", label: "Director NIC / Passport", icon: "ID" },
  { key: "shareholderNic", label: "Shareholder NIC / Passport", icon: "SH" },
  { key: "secretaryConsent", label: "Company Secretary Consent", icon: "CS" },
  { key: "officeProof", label: "Registered Office Proof", icon: "OF" },
  { key: "boDeclaration", label: "Beneficial Ownership Decl", icon: "BO" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+94|0094|0)?[1-9]\d{8}$/;
const NIC_RE = /^(?:\d{9}[VvXx]|\d{12})$/;
const PASSPORT_RE = /^[A-Za-z][A-Za-z0-9]{6,11}$/;
const NAME_RE = /^[\p{L}][\p{L}\s.'-]*$/u;

export function isValidEmail(v = "") {
  return EMAIL_RE.test(String(v).trim());
}

export function isValidPhone(v = "") {
  return PHONE_RE.test(String(v).replace(/[\s-]/g, ""));
}

export function isValidNicPassport(v = "") {
  const val = String(v).trim();
  return NIC_RE.test(val) || PASSPORT_RE.test(val);
}

export function isValidName(v = "", min = 2) {
  const val = String(v).trim();
  return val.length >= min && NAME_RE.test(val);
}

export function isValidPostalCode(v = "") {
  return /^\d{5}$/.test(String(v).trim());
}

/** Returns an error message for a date of birth, or "" if valid (18+). */
export function validateDob(v = "") {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "Enter a valid date";
  const today = new Date();
  if (d > today) return "Date of birth cannot be in the future";
  const age =
    today.getFullYear() -
    d.getFullYear() -
    (today < new Date(today.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
  if (age < 18) return "Must be at least 18 years old";
  if (age > 110) return "Enter a valid date of birth";
  return "";
}

export function validateStep1(data = {}) {
  const nextErrors = {};
  if (!data.companyType?.trim()) nextErrors.companyType = "Company type is required";

  const companyName = data.companyName?.trim();
  if (!companyName) nextErrors.companyName = "Company name is required";
  else if (companyName.length < 3)
    nextErrors.companyName = "Company name must be at least 3 characters";
  else if (companyName.length > 100)
    nextErrors.companyName = "Company name cannot exceed 100 characters";

  if (!data.applicantName?.trim()) nextErrors.applicantName = "Applicant name is required";
  else if (!isValidName(data.applicantName))
    nextErrors.applicantName = "Enter a valid name (letters only)";

  if (data.abbreviation?.trim() && !/^[A-Za-z0-9&.\- ]{2,10}$/.test(data.abbreviation.trim()))
    nextErrors.abbreviation = "Use 2-10 letters or numbers";

  const capital = data.statedCapital;
  const hasCapital = capital !== undefined && capital !== null && String(capital).trim() !== "";
  if (hasCapital && (Number.isNaN(Number(capital)) || Number(capital) <= 0))
    nextErrors.statedCapital = "Stated capital must be greater than 0";

  const invest = data.shareInvestment;
  const hasInvest = invest !== undefined && invest !== null && String(invest).trim() !== "";
  if (hasInvest) {
    if (Number.isNaN(Number(invest)) || Number(invest) < 0)
      nextErrors.shareInvestment = "Share investment cannot be negative";
    else if (hasCapital && Number(invest) > Number(capital))
      nextErrors.shareInvestment = "Share investment cannot exceed stated capital";
  }

  if (!data.address1?.trim()) nextErrors.address1 = "Address Line 1 is required";
  if (!data.city?.trim()) nextErrors.city = "City is required";
  if (!data.province?.trim()) nextErrors.province = "Province is required";
  if (!data.district?.trim()) nextErrors.district = "District is required";
  if (!data.dsOffice?.trim()) nextErrors.dsOffice = "DS office is required";
  if (data.postalCode?.trim() && !isValidPostalCode(data.postalCode))
    nextErrors.postalCode = "Postal code must be 5 digits";

  if (!data.contactEmail?.trim()) {
    nextErrors.contactEmail = "Contact email is required";
  } else if (!isValidEmail(data.contactEmail)) {
    nextErrors.contactEmail = "Enter a valid email address";
  }
  if (!data.contactNumber?.trim()) {
    nextErrors.contactNumber = "Contact number is required";
  } else if (!isValidPhone(data.contactNumber)) {
    nextErrors.contactNumber = "Enter a valid Sri Lankan number (e.g. 0771234567)";
  }
  return nextErrors;
}

export function validateStep6(data = {}) {
  if (data.officeSameAsCompany) return {};
  const office = data.registeredOffice || {};
  const nextErrors = {};
  if (!office.address1?.trim()) nextErrors.address1 = "Address Line 1 is required";
  if (!office.city?.trim()) nextErrors.city = "City is required";
  if (!office.province?.trim()) nextErrors.province = "Province is required";
  if (!office.district?.trim()) nextErrors.district = "District is required";
  if (!office.dsOffice?.trim()) nextErrors.dsOffice = "DS office is required";
  if (office.postalCode?.trim() && !isValidPostalCode(office.postalCode))
    nextErrors.postalCode = "Postal code must be 5 digits";
  return nextErrors;
}

export function getSubmissionIssues(formData = {}, documents = {}) {
  const issues = [];

  const step1Errors = validateStep1(formData);
  if (Object.keys(step1Errors).length > 0) {
    issues.push("Step 1 (Company Registration) required fields");
  }

  if (!formData.directors?.length) {
    issues.push("Step 2 (at least one Director)");
  }

  if (!formData.stakeholders?.length) {
    issues.push("Step 3 (at least one Stakeholder)");
  }

  if (!formData.secretaries?.length) {
    issues.push("Step 4 (at least one Company Secretary)");
  }

  if (!formData.beneficialOwners?.length) {
    issues.push("Step 5 (at least one Beneficial Owner)");
  }

  const step6Errors = validateStep6(formData);
  if (Object.keys(step6Errors).length > 0) {
    issues.push("Step 6 (Registered Office address)");
  }

  const missingDocs = DOCUMENT_CARDS.filter((card) => !documents[card.key]);
  if (missingDocs.length > 0) {
    issues.push(
      `Step 7 (${missingDocs.map((d) => d.label).join(", ")})`
    );
  }

  return issues;
}
