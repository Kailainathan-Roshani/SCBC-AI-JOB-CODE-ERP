import { BUSINESS_CATEGORIES, DEFAULT_TAX_RULES } from './ssclRules.js';
import { fromCents, toCents } from './formatters.js';

function isRuleEffectiveOn(rule, referenceDate) {
  if (!rule || rule.status !== 'Active') return false;
  const from = rule.effectiveFrom || '1900-01-01';
  const to = rule.effectiveTo || '2999-12-31';
  return referenceDate >= from && referenceDate <= to;
}

export function resolveEffectiveRules(rules = DEFAULT_TAX_RULES, periodEndDate, periodStartDate) {
  const refDate = periodEndDate || periodStartDate || new Date().toISOString().slice(0, 10);
  const activeRules = (rules.length ? rules : DEFAULT_TAX_RULES).filter((r) =>
    isRuleEffectiveOn(r, refDate)
  );

  // SSCL Rate
  const rateRule =
    activeRules.find((r) => r.ruleType === 'SSCL_RATE') ||
    DEFAULT_TAX_RULES.find((r) => r.ruleType === 'SSCL_RATE');

  // Registration Threshold
  const thresholdRule =
    activeRules.find((r) => r.ruleType === 'REGISTRATION_THRESHOLD') ||
    DEFAULT_TAX_RULES.find((r) => r.ruleType === 'REGISTRATION_THRESHOLD' && r.id === 'rule-threshold-2024-2026');

  // Category Percentages
  const categoryMap = {};
  BUSINESS_CATEGORIES.forEach((cat) => {
    const matched = activeRules.find(
      (r) => r.ruleType === 'LIABLE_PERCENTAGE' && r.applicableCategory === cat.code
    );
    categoryMap[cat.code] = {
      ...cat,
      liablePct: matched ? Number(matched.rateOrPercentage) : cat.defaultLiablePct,
      ruleId: matched?.id || `default-${cat.code}`,
      ruleName: matched?.ruleName || cat.label,
    };
  });

  return {
    referenceDate: refDate,
    ssclRate: rateRule ? Number(rateRule.rateOrPercentage) : 2.5,
    rateRule,
    thresholdRule,
    categoryMap,
  };
}

/**
 * Centralized decimal-safe SSCL calculator.
 * Supports either single-category input or multi-category breakdown lines.
 */
export function calculateSSCL({
  totalTurnover = 0,
  exemptTurnover = 0,
  turnoverAdjustment = 0,
  taxableCategory = 'OTHER_SERVICES',
  financialValueAddition = 0,
  categoryBreakdown = [],
  alreadyPaid = 0,
  penaltyInterest = 0,
  isSsclRegistered = 'Yes',
  quarterStartDate = '',
  quarterEndDate = '',
  taxRules = DEFAULT_TAX_RULES,
  ruleVersion = 1,
}) {
  const resolved = resolveEffectiveRules(taxRules, quarterEndDate, quarterStartDate);
  const ssclRate = resolved.ssclRate;

  const totalCents = Math.max(0, toCents(totalTurnover));
  const exemptCents = Math.max(0, toCents(exemptTurnover));
  const adjustmentCents = Math.max(0, toCents(turnoverAdjustment));
  const alreadyPaidCents = Math.max(0, toCents(alreadyPaid));
  const penaltyCents = Math.max(0, toCents(penaltyInterest));

  const warnings = [];
  const errors = [];

  if (exemptCents > totalCents) {
    errors.push('Exempt Turnover cannot exceed Total Turnover for the quarter.');
  }

  const netBeforeLiableCents = Math.max(0, totalCents - exemptCents - adjustmentCents);
  if (exemptCents + adjustmentCents > totalCents) {
    warnings.push('Exempt Turnover plus Adjustments exceed Total Turnover; net taxable turnover floored at LKR 0.00.');
  }

  let liableTurnoverCents = 0;
  let effectiveLiablePct = 0;
  let lineCalculations = [];

  const activeBreakdown = Array.isArray(categoryBreakdown)
    ? categoryBreakdown.filter((row) => Number(row.amount) > 0)
    : [];

  if (activeBreakdown.length > 0) {
    let breakdownInputTotalCents = 0;
    lineCalculations = activeBreakdown.map((line) => {
      const catInfo = resolved.categoryMap[line.category] || resolved.categoryMap.OTHER_SERVICES;
      const lineTotalCents = Math.max(0, toCents(line.amount));
      const lineExemptCents = Math.max(0, toCents(line.exemptAmount || 0));
      const lineNetCents = Math.max(0, lineTotalCents - lineExemptCents);
      breakdownInputTotalCents += lineTotalCents;

      let lineLiableCents = 0;
      if (catInfo.calculationMethod === 'VALUE_ADDITION') {
        const vaCents = Math.max(0, toCents(line.valueAddition ?? lineNetCents / 100));
        lineLiableCents = Math.round((vaCents * catInfo.liablePct) / 100);
      } else {
        lineLiableCents = Math.round((lineNetCents * catInfo.liablePct) / 100);
      }
      liableTurnoverCents += lineLiableCents;
      return {
        category: catInfo.code,
        categoryLabel: catInfo.label,
        grossAmount: fromCents(lineTotalCents),
        exemptAmount: fromCents(lineExemptCents),
        liablePercentage: catInfo.liablePct,
        calculationMethod: catInfo.calculationMethod,
        liableAmount: fromCents(lineLiableCents),
      };
    });

    if (Math.abs(breakdownInputTotalCents - totalCents) > 100) {
      warnings.push(
        `Category breakdown sum (LKR ${fromCents(breakdownInputTotalCents).toLocaleString('en-LK')}) differs from Total Turnover (LKR ${fromCents(totalCents).toLocaleString('en-LK')}).`
      );
    }
    effectiveLiablePct =
      netBeforeLiableCents > 0
        ? Number(((liableTurnoverCents / netBeforeLiableCents) * 100).toFixed(2))
        : 0;
  } else {
    const catInfo = resolved.categoryMap[taxableCategory] || resolved.categoryMap.OTHER_SERVICES;
    effectiveLiablePct = catInfo.liablePct;

    if (catInfo.calculationMethod === 'VALUE_ADDITION') {
      const vaCents = Math.max(0, toCents(financialValueAddition));
      liableTurnoverCents = Math.round((vaCents * effectiveLiablePct) / 100);
      if (totalCents > 0 && vaCents === 0) {
        warnings.push('Financial Services requires entering the statutory Value Addition base for liable turnover calculation.');
      }
    } else {
      liableTurnoverCents = Math.round((netBeforeLiableCents * effectiveLiablePct) / 100);
    }

    lineCalculations = [
      {
        category: catInfo.code,
        categoryLabel: catInfo.label,
        grossAmount: fromCents(totalCents),
        exemptAmount: fromCents(exemptCents + adjustmentCents),
        liablePercentage: effectiveLiablePct,
        calculationMethod: catInfo.calculationMethod,
        liableAmount: fromCents(liableTurnoverCents),
      },
    ];
  }

  // SSCL Payable = Liable Turnover * ssclRate / 100
  const grossSsclCents = Math.round((liableTurnoverCents * ssclRate) / 100);
  const balanceSsclCents = Math.max(0, grossSsclCents - alreadyPaidCents);
  const totalDueCents = balanceSsclCents + penaltyCents;

  // Registration threshold assessment (never auto-exempts a registered person!)
  const thresholdQtr = Number(resolved.thresholdRule?.quarterlyThreshold || 15000000);
  const thresholdAnnual = Number(resolved.thresholdRule?.annualThreshold || 60000000);
  const totalTurnoverLkr = fromCents(totalCents);
  const belowQuarterlyThreshold = totalTurnoverLkr > 0 && totalTurnoverLkr < thresholdQtr;

  let thresholdStatus = 'Above Quarterly Registration Threshold';
  if (totalTurnoverLkr === 0) {
    thresholdStatus = 'No Turnover Entered';
  } else if (belowQuarterlyThreshold && isSsclRegistered === 'Yes') {
    thresholdStatus = 'Registered Person Below Quarterly Threshold (Tax Liability Still Applies)';
    warnings.push(
      `Quarter turnover is below the period threshold (LKR ${thresholdQtr.toLocaleString('en-LK')}/qtr), but an already SSCL-registered entity is NOT automatically exempt. Refer uncertain statutory cases for senior officer review.`
    );
  } else if (belowQuarterlyThreshold && isSsclRegistered === 'No') {
    thresholdStatus = 'Unregistered & Below Quarterly Threshold (Verify 4-Quarter Rolling Total)';
    warnings.push(
      `Quarter turnover is below LKR ${thresholdQtr.toLocaleString('en-LK')}. Verify whether rolling 4 consecutive quarters exceed LKR ${thresholdAnnual.toLocaleString('en-LK')} before confirming non-registration.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    totalTurnover: fromCents(totalCents),
    exemptTurnover: fromCents(exemptCents),
    turnoverAdjustment: fromCents(adjustmentCents),
    netTaxableBase: fromCents(netBeforeLiableCents),
    applicableLiablePercentage: effectiveLiablePct,
    liableTurnover: fromCents(liableTurnoverCents),
    ssclRate,
    grossSsclPayable: fromCents(grossSsclCents),
    alreadyPaid: fromCents(alreadyPaidCents),
    balanceSsclToPay: fromCents(balanceSsclCents),
    penaltyInterest: fromCents(penaltyCents),
    totalAmountDue: fromCents(totalDueCents),
    thresholdAssessment: {
      ruleName: resolved.thresholdRule?.ruleName || 'Configured Threshold',
      effectivePeriod: resolved.thresholdRule?.applicableTaxPeriod || '',
      quarterlyThreshold: thresholdQtr,
      annualThreshold: thresholdAnnual,
      belowQuarterlyThreshold,
      statusLabel: thresholdStatus,
    },
    lineCalculations,
    taxRuleVersion: ruleVersion,
    calculatedAt: new Date().toISOString(),
  };
}
