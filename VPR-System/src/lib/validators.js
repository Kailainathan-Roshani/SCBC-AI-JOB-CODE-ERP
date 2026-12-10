import { isBusinessRequired, isSponsorRequired } from './formSchema';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s-]{6,18}$/;

function req(val, label) {
  if (val === null || val === undefined || String(val).trim() === '') {
    return `${label} is required`;
  }
  return '';
}

function finish(errors) {
  const cleaned = {};
  for (const [k, v] of Object.entries(errors)) {
    if (v) cleaned[k] = v;
  }
  return { valid: Object.keys(cleaned).length === 0, errors: cleaned };
}

export function validatePersonal(data = {}) {
  const errors = {
    fullName: req(data.fullName, 'Full name'),
    nameWithInitials: req(data.nameWithInitials, 'Name with initials'),
    nic: req(data.nic, 'NIC number'),
    passport: req(data.passport, 'Passport number'),
    dob: req(data.dob, 'Date of birth'),
    gender: req(data.gender, 'Gender'),
    maritalStatus: req(data.maritalStatus, 'Marital status'),
    nationality: req(data.nationality, 'Nationality'),
    contact: req(data.contact, 'Contact number'),
    email: req(data.email, 'Email address'),
    address: req(data.address, 'Residential address'),
    province: req(data.province, 'Province'),
    district: req(data.district, 'District'),
  };

  if (!errors.email && !EMAIL_RE.test(String(data.email).trim())) {
    errors.email = 'Enter a valid email address';
  }
  if (!errors.contact && !PHONE_RE.test(String(data.contact).trim())) {
    errors.contact = 'Enter a valid phone number';
  }
  if (data.whatsapp && !PHONE_RE.test(String(data.whatsapp).trim())) {
    errors.whatsapp = 'Enter a valid WhatsApp number';
  }

  return finish(errors);
}

export function validateVisa(data = {}) {
  const errors = {
    visaType: req(data.visaType, 'Visa type'),
    purpose: req(data.purpose, 'Purpose of travel'),
    destination: req(data.destination, 'Destination country'),
    embassy: req(data.embassy, 'Embassy / High Commission'),
    travelDate: req(data.travelDate, 'Intended travel date'),
    returnDate: req(data.returnDate, 'Intended return date'),
    category: req(data.category, 'Visa category'),
  };

  if (data.travelDate && data.returnDate && data.returnDate < data.travelDate) {
    errors.returnDate = 'Return date must be on or after travel date';
  }
  if (Number(data.applicants || 0) < 1) {
    errors.applicants = 'At least 1 applicant required';
  }
  if (data.prevRefusal === 'Yes' && !String(data.prevDetails || '').trim()) {
    errors.prevDetails = 'Please describe previous visa refusal details';
  }

  return finish(errors);
}

export function validateEmployment(data = {}) {
  const errors = {
    status: req(data.status, 'Employment status'),
  };

  if (data.status === 'Employed') {
    errors.employerName = req(data.employerName, 'Employer / Company name');
    errors.designation = req(data.designation, 'Designation / Job title');
    errors.monthlySalary = req(data.monthlySalary, 'Monthly salary');
  }

  return finish(errors);
}

export function validateBusiness(data = {}, employmentStatus = '') {
  const active =
    employmentStatus === 'Self-Employed' || employmentStatus === 'Business Owner';
  if (!active) {
    return { valid: true, errors: {} };
  }

  const errors = {
    businessName: req(data.businessName, 'Business name'),
    regNo: req(data.regNo, 'Registration number'),
    nature: req(data.nature, 'Nature of business'),
    businessAddress: req(data.businessAddress, 'Business address'),
    monthlyRevenue: req(data.monthlyRevenue, 'Monthly revenue / profit'),
  };

  return finish(errors);
}

export function validateFinancial(data = {}) {
  const errors = {
    bankName: req(data.bankName, 'Primary bank name'),
    holderName: req(data.holderName, 'Account holder name'),
    accountNo: req(data.accountNo, 'Account number'),
    accountType: req(data.accountType, 'Account type'),
    balance: req(data.balance, 'Current balance'),
    monthlyIncome: req(data.monthlyIncome, 'Monthly income'),
  };

  return finish(errors);
}

export function validateSponsor(data = {}) {
  if (data.hasSponsor !== 'Yes') {
    return { valid: true, errors: {} };
  }

  const errors = {
    fullName: req(data.fullName, 'Sponsor full name'),
    relationship: req(data.relationship, 'Relationship to applicant'),
    country: req(data.country, 'Sponsor country'),
    occupation: req(data.occupation, 'Sponsor occupation'),
    contact: req(data.contact, 'Sponsor contact number'),
    supportScope: req(data.supportScope, 'Scope of financial support'),
  };

  if (data.email && !EMAIL_RE.test(String(data.email).trim())) {
    errors.email = 'Enter a valid sponsor email';
  }

  return finish(errors);
}

export function validateTravelHistory(data = {}) {
  if (data.hasTraveled !== 'Yes') {
    return { valid: true, errors: {} };
  }

  const errors = {
    countries: req(data.countries, 'Previously visited countries'),
    dates: req(data.dates, 'Travel dates'),
    visaTypes: req(data.visaTypes, 'Visa types held'),
  };

  return finish(errors);
}

export function validateFamily(data = {}) {
  const errors = {
    father: req(data.father, "Father's name / status"),
    mother: req(data.mother, "Mother's name / status"),
  };

  if (data.membersAbroad === 'Yes' && !String(data.relationshipAbroad || '').trim()) {
    errors.relationshipAbroad = 'Specify family members abroad and relationship';
  }

  return finish(errors);
}

export function validateProperty(data = {}) {
  const hasAny =
    data.landOwnership === 'Yes' ||
    data.houseOwnership === 'Yes' ||
    data.vehicleOwnership === 'Yes';

  if (!hasAny) {
    return { valid: true, errors: {} };
  }

  const errors = {
    details: req(data.details, 'Property / asset details'),
    estimatedValue: req(data.estimatedValue, 'Estimated total value'),
  };

  return finish(errors);
}

export function validateDocuments() {
  return { valid: true, errors: {} };
}

export function validateDeclaration(data = {}) {
  const errors = {};
  if (!data.accepted) {
    errors.accepted = 'You must accept the declaration to submit';
  }
  if (!String(data.signature || '').trim()) {
    errors.signature = 'Applicant full name signature is required';
  }
  return finish(errors);
}

export function validateSection(index, formState) {
  switch (index) {
    case 0:
      return validatePersonal(formState.personal);
    case 1:
      return validateVisa(formState.visa);
    case 2:
      return validateEmployment(formState.employment);
    case 3:
      return validateBusiness(
        formState.business,
        isBusinessRequired(formState) ? formState.employment.status : ''
      );
    case 4:
      return validateFinancial(formState.financial);
    case 5:
      return validateSponsor(
        isSponsorRequired(formState) ? formState.sponsor : { hasSponsor: 'No' }
      );
    case 6:
      return validateTravelHistory(formState.travelHistory);
    case 7:
      return validateFamily(formState.family);
    case 8:
      return validateProperty(formState.property);
    case 9:
      return validateDocuments(formState.documents);
    case 10:
      return validateDeclaration(formState.declaration);
    default:
      return { valid: true, errors: {} };
  }
}

export function validateAllSections(formState) {
  const sectionResults = {};
  let firstInvalidIndex = -1;

  for (let i = 0; i <= 10; i += 1) {
    const res = validateSection(i, formState);
    sectionResults[i] = res;
    if (!res.valid && firstInvalidIndex === -1) {
      firstInvalidIndex = i;
    }
  }

  return {
    valid: firstInvalidIndex === -1,
    firstInvalidIndex,
    sectionResults,
  };
}
