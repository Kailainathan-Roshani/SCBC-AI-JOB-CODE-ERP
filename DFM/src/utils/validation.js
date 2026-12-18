import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_FILE_MIME_TYPES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUS,
  MAX_FILE_SIZE_BYTES,
  PAYMENT_METHODS,
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
} from '../constants/dfmConstants.js';
import { isDateInRange, isValidIsoDate } from './dateUtils.js';
import { getTransactionAmountMinor } from './financialCalculations.js';

/**
 * Determines which supporting document categories are required based on
 * the transaction types present in the ledger.
 */
export function getRequiredDocumentCategories(transactions = []) {
  const typesPresent = new Set(
    (Array.isArray(transactions) ? transactions : []).map((tx) => tx?.type).filter(Boolean)
  );
  return DOCUMENT_CATEGORIES.filter((cat) =>
    cat.triggeredBy.some((triggerType) => typesPresent.has(triggerType))
  );
}

/**
 * Evaluates document completeness separately from workflow status.
 * Returns `{ status, requiredCategories, missingCategories, uploadedCount, totalRequiredCount }`.
 */
export function evaluateDocumentStatus(transactions = [], documents = {}) {
  const safeDocs = documents && typeof documents === 'object' ? documents : {};
  const requiredCategories = getRequiredDocumentCategories(transactions);

  let uploadedCount = 0;
  for (const cat of DOCUMENT_CATEGORIES) {
    const list = safeDocs[cat.key];
    if (Array.isArray(list)) {
      uploadedCount += list.length;
    }
  }

  const missingCategories = requiredCategories.filter((cat) => {
    const list = safeDocs[cat.key];
    return !Array.isArray(list) || list.length === 0;
  });

  if (requiredCategories.length === 0) {
    return {
      status: uploadedCount > 0 ? DOCUMENT_STATUS.PARTIAL : DOCUMENT_STATUS.PENDING,
      requiredCategories,
      missingCategories,
      uploadedCount,
      totalRequiredCount: 0,
      allRequiredUploaded: false,
    };
  }

  if (missingCategories.length === 0) {
    return {
      status: DOCUMENT_STATUS.COMPLETE,
      requiredCategories,
      missingCategories: [],
      uploadedCount,
      totalRequiredCount: requiredCategories.length,
      allRequiredUploaded: true,
    };
  }

  const anyRequiredUploaded = missingCategories.length < requiredCategories.length;
  return {
    status: anyRequiredUploaded || uploadedCount > 0
      ? DOCUMENT_STATUS.PARTIAL
      : DOCUMENT_STATUS.PENDING,
    requiredCategories,
    missingCategories,
    uploadedCount,
    totalRequiredCount: requiredCategories.length,
    allRequiredUploaded: false,
  };
}

/**
 * Validates Step 1 — Client & Monitoring Period Details.
 * Does not invent rigid BR/PV or TIN regex formats since the SOP does not specify them.
 */
export function validateStep1(data = {}) {
  const errors = {};
  const clientName = String(data.clientName || '').trim();
  const startDate = String(data.monitoringStartDate || '').trim();
  const endDate = String(data.monitoringEndDate || '').trim();

  if (!clientName) {
    errors.clientName = 'Client / Company Name is required.';
  }

  if (!startDate) {
    errors.monitoringStartDate = 'Monitoring Period Start Date is required.';
  } else if (!isValidIsoDate(startDate)) {
    errors.monitoringStartDate = 'Enter a valid Start Date (YYYY-MM-DD).';
  }

  if (!endDate) {
    errors.monitoringEndDate = 'Monitoring Period End Date is required.';
  } else if (!isValidIsoDate(endDate)) {
    errors.monitoringEndDate = 'Enter a valid End Date (YYYY-MM-DD).';
  }

  if (isValidIsoDate(startDate) && isValidIsoDate(endDate) && endDate < startDate) {
    errors.monitoringEndDate = 'End Date cannot be earlier than Start Date.';
  }

  return errors;
}

/**
 * Validates a single transaction ledger row.
 */
export function validateTransactionRow(tx = {}, monitoringStartDate = '', monitoringEndDate = '') {
  const errors = {};

  const txDate = String(tx.transactionDate || '').trim();
  if (!txDate) {
    errors.transactionDate = 'Transaction date is required.';
  } else if (!isValidIsoDate(txDate)) {
    errors.transactionDate = 'Enter a valid date.';
  } else if (
    isValidIsoDate(monitoringStartDate) &&
    isValidIsoDate(monitoringEndDate) &&
    !isDateInRange(txDate, monitoringStartDate, monitoringEndDate)
  ) {
    errors.transactionDate = `Date must be within ${monitoringStartDate} to ${monitoringEndDate}.`;
  }

  if (!TRANSACTION_TYPES.includes(tx.type)) {
    errors.type = 'Select a valid transaction type.';
  }

  if (!TRANSACTION_CATEGORIES.includes(tx.category)) {
    errors.category = 'Select a valid category.';
  }

  if (!String(tx.description || '').trim()) {
    errors.description = 'Description is required.';
  }

  const amountResult = getTransactionAmountMinor(tx);
  if (!amountResult.ok) {
    errors.amountInput = amountResult.error;
  }

  if (!PAYMENT_METHODS.includes(tx.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment method.';
  }

  return errors;
}

/**
 * Validates Step 2 — Daily Transaction Ledger.
 * Returns `{ formError: string | null, rowErrors: Record<string, object>, hasErrors: boolean }`.
 */
export function validateStep2(transactions = [], monitoringStartDate = '', monitoringEndDate = '', { requireAtLeastOne = true } = {}) {
  const rowErrors = {};
  let hasErrors = false;
  let formError = null;

  if (!Array.isArray(transactions) || transactions.length === 0) {
    if (requireAtLeastOne) {
      formError = 'Add at least one daily transaction before proceeding.';
      hasErrors = true;
    }
    return { formError, rowErrors, hasErrors };
  }

  transactions.forEach((tx, index) => {
    const errs = validateTransactionRow(tx, monitoringStartDate, monitoringEndDate);
    if (Object.keys(errs).length > 0) {
      rowErrors[tx.id || index] = errs;
      hasErrors = true;
    }
  });

  if (hasErrors) {
    formError = 'Fix the highlighted transaction row errors before continuing.';
  }

  return { formError, rowErrors, hasErrors };
}

/**
 * Validates a Draft save (permissive: requires only non-negative valid numeric amounts on entered rows
 * and valid date ordering when both dates are provided).
 */
export function validateForDraftSave(data = {}) {
  const errors = {};
  const startDate = String(data.monitoringStartDate || '').trim();
  const endDate = String(data.monitoringEndDate || '').trim();

  if (startDate && !isValidIsoDate(startDate)) {
    errors.monitoringStartDate = 'Enter a valid Start Date (YYYY-MM-DD).';
  }
  if (endDate && !isValidIsoDate(endDate)) {
    errors.monitoringEndDate = 'Enter a valid End Date (YYYY-MM-DD).';
  }
  if (isValidIsoDate(startDate) && isValidIsoDate(endDate) && endDate < startDate) {
    errors.monitoringEndDate = 'End Date cannot be earlier than Start Date.';
  }

  const rowErrors = {};
  let invalidDraftRows = false;
  (Array.isArray(data.transactions) ? data.transactions : []).forEach((tx, idx) => {
    const rowErr = {};
    const hasAmountInput =
      (tx.amountInput !== undefined && String(tx.amountInput).trim() !== '') ||
      (tx.amount !== undefined && tx.amount !== null && tx.amount !== '');
    if (hasAmountInput) {
      const parsed = getTransactionAmountMinor(tx);
      if (!parsed.ok) {
        rowErr.amountInput = parsed.error;
        invalidDraftRows = true;
      }
    }
    if (tx.transactionDate && !isValidIsoDate(tx.transactionDate)) {
      rowErr.transactionDate = 'Enter a valid date.';
      invalidDraftRows = true;
    }
    if (Object.keys(rowErr).length > 0) {
      rowErrors[tx.id || idx] = rowErr;
    }
  });

  return {
    valid: Object.keys(errors).length === 0 && !invalidDraftRows,
    step1Errors: errors,
    rowErrors,
  };
}

/**
 * Validates full record readiness for submission to Pending Review.
 * Production requires all applicable supporting documents (`allowDocumentPending: false`).
 * Isolated development/emulator testing may pass `allowDocumentPending: true`.
 */
export function validateForSubmit(data = {}, { allowDocumentPending = false } = {}) {
  const step1Errors = validateStep1(data);
  const step2Result = validateStep2(
    data.transactions,
    data.monitoringStartDate,
    data.monitoringEndDate,
    { requireAtLeastOne: true }
  );

  const docCheck = evaluateDocumentStatus(data.transactions, data.documents);
  const docErrors = [];

  if (!allowDocumentPending && docCheck.missingCategories.length > 0) {
    docErrors.push(
      `Missing required supporting document(s): ${docCheck.missingCategories
        .map((c) => c.label)
        .join(', ')}.`
    );
  }

  const valid =
    Object.keys(step1Errors).length === 0 &&
    !step2Result.hasErrors &&
    docErrors.length === 0;

  return {
    valid,
    step1Errors,
    step2Result,
    docCheck,
    docErrors,
  };
}

/**
 * Validates an uploaded supporting file (type + size).
 */
export function validateUploadFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const size = Number(file.size || 0);
  if (size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  if (size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB maximum size limit.' };
  }

  const name = String(file.name || '').toLowerCase();
  const mime = String(file.type || '').toLowerCase();
  const hasAllowedExt = ALLOWED_FILE_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasAllowedMime = ALLOWED_FILE_MIME_TYPES.includes(mime);

  // Require both valid extension and matching MIME (or valid extension if browser omits MIME)
  if (!hasAllowedExt || (mime && !hasAllowedMime)) {
    return {
      valid: false,
      error: 'Only PDF, JPG/JPEG, and PNG files are permitted.',
    };
  }

  return { valid: true, error: null };
}
