export function isNonEmpty(val) {
  return String(val ?? '').trim().length > 0;
}

export function isValidEmail(email) {
  if (!isNonEmpty(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
}

export function isValidPhone(phone) {
  if (!isNonEmpty(phone)) return false;
  const cleaned = String(phone).replace(/[\s\-()]/g, '');
  return /^\+?[0-9]{9,15}$/.test(cleaned);
}

export function isValidAmount(val) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0;
}

export function isPositiveAmount(val) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return Number.isFinite(num) && num > 0;
}

export function isValidDateStr(val) {
  if (!isNonEmpty(val)) return false;
  const d = new Date(val);
  return !Number.isNaN(d.getTime());
}

export function isDuplicateValue(records, field, value, currentId = null) {
  const target = String(value ?? '').trim().toLowerCase();
  if (!target) return false;
  return records.some((item) => {
    if (currentId && item.id === currentId) return false;
    return String(item[field] ?? '').trim().toLowerCase() === target;
  });
}

export function validateCompanyForm(form, existingCompanies, editingId = null) {
  const errors = {};
  if (!isNonEmpty(form.registrationNumber)) {
    errors.registrationNumber = 'Company registration number is required.';
  } else if (
    isDuplicateValue(existingCompanies, 'registrationNumber', form.registrationNumber, editingId)
  ) {
    errors.registrationNumber = 'A company with this registration number already exists.';
  }

  if (!isNonEmpty(form.companyName)) {
    errors.companyName = 'Company name is required.';
  } else if (isDuplicateValue(existingCompanies, 'companyName', form.companyName, editingId)) {
    errors.companyName = 'A company with this name already exists.';
  }

  if (!isNonEmpty(form.businessAddress)) {
    errors.businessAddress = 'Business address is required.';
  }
  if (!isValidPhone(form.contactNumber)) {
    errors.contactNumber = 'Enter a valid contact number (9-15 digits).';
  }
  if (!isValidEmail(form.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!isNonEmpty(form.companyType)) {
    errors.companyType = 'Company type is required.';
  }
  if (!isValidDateStr(form.registrationDate)) {
    errors.registrationDate = 'Registration date is required.';
  }
  if (!isNonEmpty(form.status)) {
    errors.status = 'Company status is required.';
  }
  return errors;
}

export function validateClientForm(form, existingClients, editingId = null) {
  const errors = {};
  if (!isNonEmpty(form.clientName)) {
    errors.clientName = 'Client name is required.';
  }
  if (!isValidPhone(form.contactNumber)) {
    errors.contactNumber = 'Enter a valid phone number (9-15 digits).';
  }
  if (!isValidEmail(form.email)) {
    errors.email = 'Enter a valid email address.';
  } else if (isDuplicateValue(existingClients, 'email', form.email, editingId)) {
    errors.email = 'Another client already uses this email address.';
  }
  if (!isNonEmpty(form.address)) {
    errors.address = 'Client address is required.';
  }
  if (!isNonEmpty(form.companyId)) {
    errors.companyId = 'Associated company is required.';
  }
  if (!isNonEmpty(form.status)) {
    errors.status = 'Client status is required.';
  }
  return errors;
}

export function validateVatRegistrationForm(form, existingRegs, editingId = null) {
  const errors = {};
  if (!isNonEmpty(form.vatNumber)) {
    errors.vatNumber = 'VAT registration number is required.';
  } else if (isDuplicateValue(existingRegs, 'vatNumber', form.vatNumber, editingId)) {
    errors.vatNumber = 'This VAT registration number already exists.';
  }
  if (!isNonEmpty(form.companyId)) {
    errors.companyId = 'Select a registered company.';
  }
  if (!isValidDateStr(form.registrationDate)) {
    errors.registrationDate = 'VAT registration date is required.';
  }
  if (!isValidDateStr(form.effectiveDate)) {
    errors.effectiveDate = 'Effective date is required.';
  }
  if (
    isValidDateStr(form.registrationDate) &&
    isValidDateStr(form.effectiveDate) &&
    form.effectiveDate < form.registrationDate
  ) {
    errors.effectiveDate = 'Effective date cannot be earlier than registration date.';
  }
  if (!isNonEmpty(form.status)) {
    errors.status = 'VAT registration status is required.';
  }
  return errors;
}

export function validateSaleForm(form, existingSales, editingId = null) {
  const errors = {};
  if (!isNonEmpty(form.companyId)) errors.companyId = 'Company is required.';
  if (!isNonEmpty(form.invoiceNumber)) {
    errors.invoiceNumber = 'Sales invoice number is required.';
  } else if (isDuplicateValue(existingSales, 'invoiceNumber', form.invoiceNumber, editingId)) {
    errors.invoiceNumber = 'Sales invoice number already exists.';
  }
  if (!isValidDateStr(form.invoiceDate)) errors.invoiceDate = 'Invoice date is required.';
  if (!isNonEmpty(form.customerName)) errors.customerName = 'Customer name is required.';
  if (form.customerEmail && !isValidEmail(form.customerEmail)) {
    errors.customerEmail = 'Enter a valid customer email address.';
  }
  if (form.customerPhone && !isValidPhone(form.customerPhone)) {
    errors.customerPhone = 'Enter a valid customer phone number.';
  }
  if (!isPositiveAmount(form.taxableAmount)) {
    errors.taxableAmount = 'Taxable amount must be greater than 0.';
  }
  if (!isValidAmount(form.vatRate)) {
    errors.vatRate = 'Select or enter a valid VAT rate.';
  }
  return errors;
}

export function validatePurchaseForm(form, existingPurchases, editingId = null) {
  const errors = {};
  if (!isNonEmpty(form.companyId)) errors.companyId = 'Company is required.';
  if (!isNonEmpty(form.invoiceNumber)) {
    errors.invoiceNumber = 'Purchase invoice number is required.';
  } else if (isDuplicateValue(existingPurchases, 'invoiceNumber', form.invoiceNumber, editingId)) {
    errors.invoiceNumber = 'Purchase invoice number already exists.';
  }
  if (!isValidDateStr(form.invoiceDate)) errors.invoiceDate = 'Invoice date is required.';
  if (!isNonEmpty(form.supplierName)) errors.supplierName = 'Supplier name is required.';
  if (form.supplierPhone && !isValidPhone(form.supplierPhone)) {
    errors.supplierPhone = 'Enter a valid supplier phone number.';
  }
  if (!isPositiveAmount(form.taxableAmount)) {
    errors.taxableAmount = 'Taxable amount must be greater than 0.';
  }
  if (!isValidAmount(form.vatRate)) {
    errors.vatRate = 'Select or enter a valid VAT rate.';
  }
  return errors;
}
