// Fee parsing, calculation, and LKR formatting helpers.

export function hasFeeInput(value) {
  return value !== '' && value !== null && value !== undefined;
}

export function parseNonNegativeNumber(value) {
  if (!hasFeeInput(value)) return NaN;
  const normalized = String(value).replace(/,/g, '').trim();
  if (!normalized) return NaN;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}

export function isValidFee(value) {
  return Number.isFinite(parseNonNegativeNumber(value));
}

export function toNumber(value) {
  const num = parseNonNegativeNumber(value);
  return Number.isFinite(num) ? num : 0;
}

export function calcTotal(governmentFee, serviceFee) {
  const sum = toNumber(governmentFee) + toNumber(serviceFee);
  return Math.round(sum * 100) / 100;
}

export function formatLKR(amount) {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `LKR ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
