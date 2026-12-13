const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCompanyDetails(data = {}) {
  const errors = {};
  if (!data.companyName?.trim()) errors.companyName = 'Company name is required.';
  if (!data.registrationNumber?.trim()) errors.registrationNumber = 'Registration number is required.';
  if (!data.companyType?.trim()) errors.companyType = 'Company type is required.';
  if (!data.incorporationDate) errors.incorporationDate = 'Incorporation date is required.';
  if (!data.annualReturnDate) errors.annualReturnDate = 'Annual return made-up date is required.';
  if (!data.financialYearEnd) errors.financialYearEnd = 'Financial year-end date is required.';
  if (!data.registeredAddress?.trim()) errors.registeredAddress = 'Registered office address is required.';
  if (!data.email?.trim()) {
    errors.email = 'Official email address is required.';
  } else if (!EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.phone?.trim()) errors.phone = 'Contact telephone number is required.';
  if (
    data.incorporationDate &&
    data.annualReturnDate &&
    data.annualReturnDate < data.incorporationDate
  ) {
    errors.annualReturnDate = 'Annual return date cannot precede incorporation date.';
  }
  return errors;
}

export function validateShareCapitalItem(data = {}) {
  const errors = {};
  const shares = Number(data.numberOfShares);
  const nominal = Number(data.nominalValuePerShare);
  const paidUp = Number(data.paidUpAmount || 0);

  if (!data.shareClass?.trim()) errors.shareClass = 'Share class is required.';
  if (!data.currency?.trim()) errors.currency = 'Currency is required.';
  if (!shares || shares <= 0) errors.numberOfShares = 'Enter a positive number of shares.';
  if (!nominal || nominal <= 0) errors.nominalValuePerShare = 'Nominal value per share must be greater than 0.';
  if (paidUp < 0) errors.paidUpAmount = 'Paid-up amount cannot be negative.';
  if (shares > 0 && nominal > 0 && paidUp > shares * nominal + 0.001) {
    errors.paidUpAmount = 'Paid-up amount cannot exceed total nominal issued value.';
  }
  return errors;
}

export function validateShareholderItem(data = {}) {
  const errors = {};
  const shares = Number(data.numberOfShares);
  if (!data.fullName?.trim()) errors.fullName = 'Shareholder name is required.';
  if (!data.shareholderType?.trim()) errors.shareholderType = 'Shareholder type is required.';
  if (!data.idOrRegNumber?.trim()) errors.idOrRegNumber = 'NIC / Passport / Reg. No. is required.';
  if (!data.shareClass?.trim()) errors.shareClass = 'Share class is required.';
  if (!shares || shares <= 0) errors.numberOfShares = 'Number of shares must be greater than 0.';
  if (!data.address?.trim()) errors.address = 'Address is required.';
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateDirectorItem(data = {}) {
  const errors = {};
  if (!data.fullName?.trim()) errors.fullName = 'Full name is required.';
  if (!data.designation?.trim()) errors.designation = 'Designation is required.';
  if (!data.idOrPassport?.trim()) errors.idOrPassport = 'NIC / Passport number is required.';
  if (!data.nationality?.trim()) errors.nationality = 'Nationality is required.';
  if (!data.appointmentDate) errors.appointmentDate = 'Appointment date is required.';
  if (!data.residentialAddress?.trim()) errors.residentialAddress = 'Residential address is required.';
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateSecretary(data = {}) {
  const errors = {};
  if (!data.fullName?.trim()) errors.fullName = 'Company Secretary name is required.';
  if (!data.secretaryType?.trim()) errors.secretaryType = 'Secretary type is required.';
  if (!data.qualificationOrRegNo?.trim()) {
    errors.qualificationOrRegNo = 'Registration or professional membership number is required.';
  }
  if (!data.appointmentDate) errors.appointmentDate = 'Appointment date is required.';
  if (!data.address?.trim()) errors.address = 'Address is required.';
  if (data.email?.trim() && !EMAIL_REGEX.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateAuditorAccounting(auditor = {}, accounting = {}) {
  const auditorErrors = {};
  if (auditor.auditorExempt) {
    if (!auditor.exemptionReason?.trim()) {
      auditorErrors.exemptionReason = 'Statutory exemption basis is required.';
    }
  } else {
    if (!auditor.firmName?.trim()) auditorErrors.firmName = 'Auditor / firm name is required.';
    if (!auditor.registrationNumber?.trim()) {
      auditorErrors.registrationNumber = 'Auditor registration number is required.';
    }
    if (!auditor.leadPartner?.trim()) auditorErrors.leadPartner = 'Lead engagement partner is required.';
    if (!auditor.appointmentDate) auditorErrors.appointmentDate = 'Appointment date is required.';
    if (!auditor.officeAddress?.trim()) auditorErrors.officeAddress = 'Office address is required.';
    if (auditor.email?.trim() && !EMAIL_REGEX.test(auditor.email.trim())) {
      auditorErrors.email = 'Enter a valid email address.';
    }
  }

  const accountingErrors = {};
  if (!accounting.recordsLocation?.trim()) {
    accountingErrors.recordsLocation = 'Location of accounting records is required.';
  }
  if (!accounting.accountingPeriodStart) {
    accountingErrors.accountingPeriodStart = 'Accounting period start date is required.';
  }
  if (!accounting.accountingPeriodEnd) {
    accountingErrors.accountingPeriodEnd = 'Accounting period end date is required.';
  }
  if (
    accounting.accountingPeriodStart &&
    accounting.accountingPeriodEnd &&
    accounting.accountingPeriodEnd < accounting.accountingPeriodStart
  ) {
    accountingErrors.accountingPeriodEnd = 'Period end date cannot precede start date.';
  }
  if (!accounting.accountingFramework?.trim()) {
    accountingErrors.accountingFramework = 'Accounting framework is required.';
  }
  if (!accounting.custodianName?.trim()) {
    accountingErrors.custodianName = 'Records custodian name is required.';
  }

  return { auditorErrors, accountingErrors };
}

export function validateAgmDetails(data = {}) {
  const errors = {};
  if (!data.agmStatus?.trim()) errors.agmStatus = 'AGM status is required.';
  if (data.agmStatus === 'Held') {
    if (!data.agmDate) errors.agmDate = 'AGM date is required.';
    if (!data.agmVenue?.trim()) errors.agmVenue = 'AGM venue / mode is required.';
    if (!data.chairperson?.trim()) errors.chairperson = 'Chairperson name is required.';
    if (!data.quorumPresent?.toString().trim()) errors.quorumPresent = 'Quorum details are required.';
  } else if (data.agmStatus === 'Written Resolution' || data.agmStatus === 'Dispensed / Exempt') {
    if (!data.resolutionDate) errors.resolutionDate = 'Resolution / dispensation date is required.';
    if (!data.statutoryBasis?.trim()) errors.statutoryBasis = 'Statutory basis or resolution reference is required.';
  }
  return errors;
}

export function validateBeneficialOwnerItem(data = {}) {
  const errors = {};
  const pct = Number(data.ownershipPercentage);
  if (!data.fullName?.trim()) errors.fullName = 'Beneficial owner name is required.';
  if (!data.idOrPassport?.trim()) errors.idOrPassport = 'NIC / Passport number is required.';
  if (!data.nationality?.trim()) errors.nationality = 'Nationality is required.';
  if (!pct || pct <= 0 || pct > 100) {
    errors.ownershipPercentage = 'Ownership percentage must be between 0.01 and 100.';
  }
  if (!data.controlNature?.trim()) errors.controlNature = 'Nature of ownership / control is required.';
  if (!data.effectiveDate) errors.effectiveDate = 'Effective date is required.';
  if (!data.residentialAddress?.trim()) errors.residentialAddress = 'Residential address is required.';
  return errors;
}

export function validateDeclaration(data = {}) {
  const errors = {};
  if (!data.declarantName?.trim()) errors.declarantName = 'Declarant full name is required.';
  if (!data.declarantRole?.trim()) errors.declarantRole = 'Declarant capacity is required.';
  if (!data.declarantIdNumber?.trim()) errors.declarantIdNumber = 'Declarant ID / Passport number is required.';
  if (!data.declarationDate) errors.declarationDate = 'Declaration date is required.';
  if (!data.confirmedTrueAndCorrect) {
    errors.confirmedTrueAndCorrect = 'You must confirm the Form 15 particulars are true and complete.';
  }
  if (!data.confirmedStatutoryCompliance) {
    errors.confirmedStatutoryCompliance = 'You must confirm statutory authority to file this return.';
  }
  return errors;
}

export function validatePayment(data = {}) {
  const errors = {};
  const amount = Number(data.amount);
  if (!data.paymentMethod?.trim()) errors.paymentMethod = 'Select a payment method.';
  if (!data.payerName?.trim()) errors.payerName = 'Payer name is required.';
  if (!data.referenceNumber?.trim()) errors.referenceNumber = 'Payment reference number is required.';
  if (!amount || amount <= 0) errors.amount = 'Fee amount must be greater than 0.';
  return errors;
}

export function evaluateBundleReadiness(bundle) {
  const {
    company,
    shareCapital = [],
    shareholders = [],
    directors = [],
    secretary,
    auditor,
    accountingRecord,
    agmDetail,
    beneficialOwners = [],
    attachments = [],
    declaration,
    application,
  } = bundle || {};

  const companyIssues = Object.values(validateCompanyDetails(company || {}));
  const capitalIssues =
    shareCapital.length === 0 ? ['Add at least one share capital class.'] : [];
  const shareholderIssues =
    shareholders.length === 0 ? ['Add at least one shareholder record.'] : [];

  const officerIssues = [];
  if (directors.length === 0) officerIssues.push('Add at least one director.');
  const secErrors = Object.values(validateSecretary(secretary || {}));
  if (secErrors.length > 0) officerIssues.push(...secErrors);

  const { auditorErrors, accountingErrors } = validateAuditorAccounting(
    auditor || {},
    accountingRecord || {}
  );
  const auditorIssues = [
    ...Object.values(auditorErrors),
    ...Object.values(accountingErrors),
  ];

  const agmIssues = Object.values(validateAgmDetails(agmDetail || {}));

  const boIssues =
    beneficialOwners.length === 0 && !application?.beneficialOwnershipNotApplicable
      ? ['Add at least one beneficial owner or record a statutory declaration of none.']
      : [];

  const attachmentIssues =
    attachments.length === 0
      ? ['Upload at least one supporting statutory document (e.g., Financial Statements).']
      : [];

  const declarationIssues = Object.values(validateDeclaration(declaration || {}));

  const checks = [
    { stepIndex: 0, id: 'company-details', title: 'Company Details', issues: companyIssues },
    { stepIndex: 1, id: 'share-capital', title: 'Share Capital', issues: capitalIssues },
    { stepIndex: 2, id: 'shareholders', title: 'Shareholders', issues: shareholderIssues },
    { stepIndex: 3, id: 'directors-secretary', title: 'Directors & Secretary', issues: officerIssues },
    { stepIndex: 4, id: 'auditor-accounting', title: 'Auditor & Accounting Records', issues: auditorIssues },
    { stepIndex: 5, id: 'agm-details', title: 'AGM Details', issues: agmIssues },
    { stepIndex: 6, id: 'beneficial-ownership', title: 'Beneficial Ownership', issues: boIssues },
    { stepIndex: 7, id: 'attachments', title: 'Attachments', issues: attachmentIssues },
    { stepIndex: 8, id: 'declaration', title: 'Declaration', issues: declarationIssues },
  ].map((item) => ({ ...item, valid: item.issues.length === 0 }));

  const isReady = checks.every((c) => c.valid);
  return { checks, isReady };
}
