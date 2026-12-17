import { IDENTIFICATION_TYPE } from '../constants/statuses';

export function normalizeText(value) {
  return String(value ?? '').trim();
}

export function normalizeNic(value) {
  return normalizeText(value).replace(/[\s-]+/g, '').toUpperCase();
}

export function normalizePassport(value) {
  return normalizeText(value).replace(/[\s-]+/g, '').toUpperCase();
}

export function normalizeTin(value) {
  return normalizeText(value).replace(/[\s-]+/g, '').toUpperCase();
}

export function normalizePvNumber(value) {
  return normalizeText(value).replace(/[\s-]+/g, '').toUpperCase();
}

export function normalizeAssessmentYear(value) {
  return normalizeText(value)
    .replace(/[\s/]+/g, '-')
    .toUpperCase();
}

export function getPrimaryIdValue(form) {
  if (!form) return '';
  if (form.identificationType === IDENTIFICATION_TYPE.PASSPORT) {
    return normalizePassport(form.passportNumber);
  }
  return normalizeNic(form.nicNumber);
}

/**
 * Builds the composite duplicate-detection key from:
 * - Normalized NIC or Passport Number
 * - Normalized PV Registration Number
 * - Normalized Assessment Year
 *
 * Returns null when any of the three components is not yet filled
 * (e.g., minimal Draft saved at Step 1 only).
 */
export function buildRegistryKey(form) {
  const idType =
    form?.identificationType === IDENTIFICATION_TYPE.PASSPORT
      ? IDENTIFICATION_TYPE.PASSPORT
      : IDENTIFICATION_TYPE.NIC;
  const normalizedId =
    idType === IDENTIFICATION_TYPE.PASSPORT
      ? normalizePassport(form?.passportNumber)
      : normalizeNic(form?.nicNumber);
  const normalizedPv = normalizePvNumber(form?.pvRegistrationNumber);
  const normalizedYear = normalizeAssessmentYear(form?.assessmentYear);

  if (!normalizedId || !normalizedPv || !normalizedYear) {
    return null;
  }

  const safePart = (part) => part.replace(/[^A-Z0-9_-]/g, '_');
  const key = `${idType}_${safePart(normalizedId)}__${safePart(
    normalizedPv
  )}__${safePart(normalizedYear)}`;

  return {
    key,
    idType,
    normalizedId,
    normalizedPv,
    normalizedYear,
  };
}

export function toSafeNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return 0;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}
