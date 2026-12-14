const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[\d\s().-]{7,20}$/;

export function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

export function isValidEmail(email) {
  if (isEmpty(email)) return false;
  return EMAIL_REGEX.test(String(email).trim());
}

export function isValidPhone(phone) {
  if (isEmpty(phone)) return false;
  const trimmed = String(phone).trim();
  const digits = trimmed.replace(/\D/g, '');
  return PHONE_REGEX.test(trimmed) && digits.length >= 7 && digits.length <= 15;
}

export function isValidDateString(dateStr) {
  if (isEmpty(dateStr)) return false;
  const parsed = new Date(dateStr);
  return !Number.isNaN(parsed.getTime());
}

export function validateStep(stepId, formData) {
  const errors = {};

  switch (stepId) {
    case 'company': {
      const c = formData.companyDetails || {};
      if (isEmpty(c.registrationNumber)) {
        errors.registrationNumber = 'Company registration number is required.';
      }
      if (isEmpty(c.companyName)) {
        errors.companyName = 'Company name is required.';
      }
      if (isEmpty(c.companyType)) {
        errors.companyType = 'Please select a company type.';
      }
      if (!isValidDateString(c.dateOfIncorporation)) {
        errors.dateOfIncorporation = 'Valid date of incorporation is required.';
      } else if (new Date(c.dateOfIncorporation) > new Date()) {
        errors.dateOfIncorporation = 'Date of incorporation cannot be in the future.';
      }
      if (isEmpty(c.registeredOfficeAddress)) {
        errors.registeredOfficeAddress = 'Registered office address is required.';
      }
      if (!isValidEmail(c.email)) {
        errors.email = 'Please enter a valid corporate email address.';
      }
      if (!isValidPhone(c.contactNumber)) {
        errors.contactNumber = 'Please enter a valid contact number (7–15 digits).';
      }
      break;
    }

    case 'financialYear': {
      const fy = formData.financialYearDetails || {};
      if (!isValidDateString(fy.startDate)) {
        errors.startDate = 'Financial year start date is required.';
      }
      if (!isValidDateString(fy.endDate)) {
        errors.endDate = 'Financial year end date is required.';
      }
      if (isValidDateString(fy.startDate) && isValidDateString(fy.endDate)) {
        if (new Date(fy.endDate) <= new Date(fy.startDate)) {
          errors.endDate = 'Financial year end date must be after the start date.';
        }
      }
      if (isEmpty(fy.reportingPeriod)) {
        errors.reportingPeriod = 'Relevant reporting period is required.';
      }
      break;
    }

    case 'noOperation': {
      const noOp = formData.noOperationDetails || {};
      if (isEmpty(noOp.status)) {
        errors.status = 'No operation status is required.';
      }
      if (isEmpty(noOp.periodOfNonOperation)) {
        errors.periodOfNonOperation = 'Period of non-operation is required.';
      }
      if (isEmpty(noOp.reason)) {
        errors.reason = 'Reason for non-operation is required.';
      }
      if (isEmpty(noOp.businessActivityStatus)) {
        errors.businessActivityStatus = 'Business activity status is required.';
      }
      if (isEmpty(noOp.supportingExplanation) || String(noOp.supportingExplanation).trim().length < 10) {
        errors.supportingExplanation = 'Please provide a supporting explanation (minimum 10 characters).';
      }
      break;
    }

    case 'directors': {
      const directors = formData.directors || [];
      if (directors.length === 0) {
        errors._general = 'At least one director must be added.';
      } else {
        directors.forEach((dir, idx) => {
          if (isEmpty(dir.fullName)) {
            errors[`${idx}.fullName`] = 'Director full name is required.';
          }
          if (isEmpty(dir.identificationNumber)) {
            errors[`${idx}.identificationNumber`] = 'Director identification number is required.';
          }
          if (isEmpty(dir.residentialAddress)) {
            errors[`${idx}.residentialAddress`] = 'Residential address is required.';
          }
          if (!isValidEmail(dir.email)) {
            errors[`${idx}.email`] = 'Valid director email is required.';
          }
          if (!isValidPhone(dir.contactNumber)) {
            errors[`${idx}.contactNumber`] = 'Valid director contact number is required.';
          }
        });
      }
      break;
    }

    case 'secretary': {
      const sec = formData.secretaryDetails || {};
      if (isEmpty(sec.fullName)) {
        errors.fullName = 'Secretary full name is required.';
      }
      if (isEmpty(sec.registrationNumber)) {
        errors.registrationNumber = 'Secretary registration number is required.';
      }
      if (isEmpty(sec.address)) {
        errors.address = 'Secretary address is required.';
      }
      if (!isValidEmail(sec.email)) {
        errors.email = 'Valid secretary email address is required.';
      }
      if (!isValidPhone(sec.contactNumber)) {
        errors.contactNumber = 'Valid secretary contact number is required.';
      }
      break;
    }

    case 'documents': {
      const docs = formData.documents || [];
      if (docs.length === 0) {
        errors.documents = 'Please upload at least one supporting document (PDF, JPG, JPEG, or PNG).';
      }
      break;
    }

    case 'declaration': {
      const dec = formData.declaration || {};
      if (isEmpty(dec.authorizedPersonName)) {
        errors.authorizedPersonName = 'Authorized person name is required.';
      }
      if (isEmpty(dec.designation)) {
        errors.designation = 'Designation is required.';
      }
      if (!isValidDateString(dec.declarationDate)) {
        errors.declarationDate = 'Valid declaration date is required.';
      } else if (new Date(dec.declarationDate) > new Date()) {
        errors.declarationDate = 'Declaration date cannot be in the future.';
      }
      if (!dec.confirmed) {
        errors.confirmed = 'You must confirm the declaration statement before proceeding.';
      }
      break;
    }

    default:
      break;
  }

  return errors;
}

export function validateAllSections(steps, formData) {
  const errorsByStep = {};
  let firstInvalidStepIndex = -1;

  steps.forEach((step, idx) => {
    if (step.id === 'review') return;
    const stepErrors = validateStep(step.id, formData);
    if (Object.keys(stepErrors).length > 0) {
      errorsByStep[step.id] = stepErrors;
      if (firstInvalidStepIndex === -1) {
        firstInvalidStepIndex = idx;
      }
    }
  });

  return {
    isValid: firstInvalidStepIndex === -1,
    errorsByStep,
    firstInvalidStepIndex,
  };
}
