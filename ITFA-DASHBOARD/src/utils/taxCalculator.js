import { toNumber } from './formatters.js';

function applyRounding(value, roundingMode = 'nearest') {
  if (roundingMode === 'floor') return Math.floor(value);
  if (roundingMode === 'none') return Number(value.toFixed(2));
  return Math.round(value);
}

/**
 * Reusable ITFA tax calculation module.
 * IMPORTANT: Never invents official tax brackets, rates, or reliefs.
 * Only performs official tax liability computation when `taxRule` for the
 * selected assessment year is present, has brackets, and has
 * `verificationStatus === 'verified'`.
 */
export function calculateITFATax({
  employment = {},
  otherIncome = {},
  deductions = {},
  taxRule = null,
  settings = {},
}) {
  const annualSalary = Math.max(0, toNumber(employment.annualSalary));
  const businessIncome = Math.max(0, toNumber(otherIncome.businessIncome));
  const rentalIncome = Math.max(0, toNumber(otherIncome.rentalIncome));
  const bankInterest = Math.max(0, toNumber(otherIncome.bankInterest));
  const dividendIncome = Math.max(0, toNumber(otherIncome.dividendIncome));
  const foreignIncome = Math.max(0, toNumber(otherIncome.foreignIncome));
  const otherInc = Math.max(0, toNumber(otherIncome.otherIncome));

  const totalIncome =
    annualSalary +
    businessIncome +
    rentalIncome +
    bankInterest +
    dividendIncome +
    foreignIncome +
    otherInc;

  const apitCredits = Math.max(0, toNumber(employment.apitDeducted));
  const aitCredits = Math.max(0, toNumber(otherIncome.aitCredits));

  const verificationStatus = taxRule?.verificationStatus || 'incomplete';
  const brackets = Array.isArray(taxRule?.brackets) ? [...taxRule.brackets] : [];
  const rulesVerified =
    verificationStatus === 'verified' && brackets.length > 0;

  // Relief rules check: never apply a relief unless enabled in the year's rule config
  const reliefConfigs = taxRule?.reliefs || {};
  const appliedReliefs = [];

  const reliefMap = [
    ['personalRelief', 'Personal Relief'],
    ['lifeInsurance', 'Life Insurance Premium'],
    ['donations', 'Donations'],
    ['solarRelief', 'Solar Relief'],
    ['qualifyingPayments', 'Qualifying Payments'],
    ['otherReliefs', 'Other Applicable Reliefs'],
  ];

  let totalDeductions = 0;

  for (const [key, fallbackLabel] of reliefMap) {
    const cfg = reliefConfigs[key];
    const requested = Math.max(0, toNumber(deductions[key]));

    if (!cfg || !cfg.enabled) {
      appliedReliefs.push({
        key,
        label: cfg?.label || fallbackLabel,
        requested,
        allowed: 0,
        enabled: false,
        reason: 'Not enabled for this assessment year',
      });
      continue;
    }

    const cap = toNumber(cfg.maxCap);
    const allowed = cap > 0 ? Math.min(requested, cap) : requested;
    totalDeductions += allowed;
    appliedReliefs.push({
      key,
      label: cfg.label || fallbackLabel,
      requested,
      allowed,
      enabled: true,
      maxCap: cap,
    });
  }

  // If rules are missing or unverified, return clear unverified state without inventing liability
  if (!rulesVerified) {
    return {
      rulesVerified: false,
      verificationStatus,
      totalIncome,
      totalDeductions: rulesVerified ? totalDeductions : 0,
      taxableIncome: null,
      taxPayable: null,
      apitCredits,
      aitCredits,
      balanceTaxPayable: null,
      refundAmount: null,
      appliedReliefs,
      bracketBreakdown: [],
      calculationNotice:
        verificationStatus === 'configured'
          ? 'Tax rules for this assessment year are configured but not yet marked Verified in Settings & ITFA Rules. Official tax liability is withheld.'
          : 'Tax rules are not configured or verified for this assessment year. Configure and verify brackets and reliefs in Settings & ITFA Rules before calculating official tax liability.',
    };
  }

  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const sortedBrackets = brackets
    .map((b) => ({
      label: b.label || '',
      min: Math.max(0, toNumber(b.min)),
      max: b.max === '' || b.max === null || b.max === undefined ? null : toNumber(b.max),
      rate: Math.max(0, toNumber(b.rate)),
    }))
    .sort((a, b) => a.min - b.min);

  let remaining = taxableIncome;
  let previousUpper = 0;
  let grossTax = 0;
  const bracketBreakdown = [];

  for (const bracket of sortedBrackets) {
    if (remaining <= 0) break;
    const lower = Math.max(previousUpper, bracket.min);
    const upper = bracket.max;
    let slice = 0;

    if (upper === null) {
      slice = Math.max(0, taxableIncome - lower);
    } else if (upper > lower) {
      slice = Math.max(0, Math.min(taxableIncome, upper) - lower);
    }

    if (slice > 0) {
      const taxForSlice = (slice * bracket.rate) / 100;
      grossTax += taxForSlice;
      remaining -= slice;
      bracketBreakdown.push({
        label:
          bracket.label ||
          (upper === null
            ? `Above LKR ${lower.toLocaleString('en-LK')}`
            : `LKR ${lower.toLocaleString('en-LK')} – ${upper.toLocaleString('en-LK')}`),
        rate: bracket.rate,
        taxableSlice: slice,
        taxAmount: taxForSlice,
      });
    }
    if (upper !== null) {
      previousUpper = Math.max(previousUpper, upper);
    }
  }

  const roundingMode = settings?.roundingMode || 'nearest';
  const roundedGrossTax = applyRounding(grossTax, roundingMode);
  const totalCredits = apitCredits + aitCredits;
  const balanceTaxPayable = Math.max(0, applyRounding(roundedGrossTax - totalCredits, roundingMode));
  const refundAmount = Math.max(0, applyRounding(totalCredits - roundedGrossTax, roundingMode));

  return {
    rulesVerified: true,
    verificationStatus: 'verified',
    totalIncome,
    totalDeductions,
    taxableIncome,
    taxPayable: roundedGrossTax,
    apitCredits,
    aitCredits,
    balanceTaxPayable,
    refundAmount,
    appliedReliefs,
    bracketBreakdown,
    calculationNotice: null,
  };
}
