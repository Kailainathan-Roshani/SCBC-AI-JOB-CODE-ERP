import { roundMoney } from './formatters';

export function isBlank(val) {
  return val === null || val === undefined || String(val).trim() === '';
}

export function validatePositiveNumber(val, label) {
  if (isBlank(val)) return `${label} is required.`;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) {
    return `${label} must be greater than zero.`;
  }
  return null;
}

export function validateNonNegativeNumber(val, label) {
  if (isBlank(val)) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    return `${label} cannot be negative.`;
  }
  return null;
}

export function validateEmail(val) {
  if (isBlank(val)) return 'Email Address is required.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(String(val).trim())) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function calculateTradeTotals({ quantity, unitPrice, discount = 0, taxRate = 0 }) {
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(unitPrice) || 0);
  const disc = Math.max(0, Number(discount) || 0);
  const taxPct = Math.max(0, Number(taxRate) || 0);

  const subtotal = roundMoney(qty * price);
  const effectiveDiscount = roundMoney(Math.min(disc, subtotal));
  const taxableBase = roundMoney(Math.max(0, subtotal - effectiveDiscount));
  const taxAmount = roundMoney(taxableBase * (taxPct / 100));
  const totalAmount = roundMoney(taxableBase + taxAmount);

  return {
    subtotal,
    discount: effectiveDiscount,
    taxableBase,
    taxAmount,
    totalAmount,
  };
}
