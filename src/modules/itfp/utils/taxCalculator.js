// Precise integer-cent (LKR * 100) individual income tax engine.
// Never assumes unverified tax rates or mixes Assessment Year rules.

function toCents(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function fromCents(cents) {
  return Math.round(cents) / 100;
}

export function calculateTax(input = {}, rules = null) {
  const totalGrossCents = toCents(input.totalGross);
  const otherAssessableCents = toCents(input.otherAssessable);
  const totalAssessableCents = totalGrossCents + otherAssessableCents;

  const employeeEpfCents = toCents(input.employeeEPF);
  const employerEtfCents = toCents(input.employerETF);
  const rawOtherDeductionsCents = toCents(input.otherDeductions ?? input.deductions);

  const isVerified = Boolean(rules && rules.verified === true && Array.isArray(rules.slabs) && rules.slabs.length > 0);

  // Apply only deductions permitted by verified Assessment Year rules.
  let eligibleEpfCents = 0;
  let eligibleOtherDedCents = rawOtherDeductionsCents;
  if (rules) {
    if (rules.allowEmployeeEPFDeduction) {
      const epfCapCents = rules.maxEPFDeduction != null ? toCents(rules.maxEPFDeduction) : employeeEpfCents;
      eligibleEpfCents = Math.min(employeeEpfCents, epfCapCents);
    }
    if (rules.maxOtherDeductions != null) {
      eligibleOtherDedCents = Math.min(rawOtherDeductionsCents, toCents(rules.maxOtherDeductions));
    }
  }

  const qualifyingDeductionsCents = eligibleEpfCents + eligibleOtherDedCents;
  const personalReliefCents = isVerified ? toCents(rules.personalRelief) : 0;

  const taxableIncomeCents = Math.max(
    0,
    totalAssessableCents - qualifyingDeductionsCents - personalReliefCents
  );

  let taxPayableCents = 0;
  const breakdown = [];

  if (isVerified) {
    for (const slab of rules.slabs) {
      const fromCentsVal = toCents(slab.from || 0);
      const toCentsVal =
        slab.to === null || slab.to === undefined ? Infinity : toCents(slab.to);
      const rate = Number(slab.rate) || 0;

      if (taxableIncomeCents > fromCentsVal) {
        const sliceCents = Math.max(
          0,
          Math.min(taxableIncomeCents, toCentsVal) - fromCentsVal
        );
        if (sliceCents > 0) {
          const slabTaxCents = Math.round(sliceCents * rate);
          taxPayableCents += slabTaxCents;
          breakdown.push({
            from: fromCents(fromCentsVal),
            to: toCentsVal === Infinity ? 'Above' : fromCents(toCentsVal),
            rate,
            amount: fromCents(sliceCents),
            tax: fromCents(slabTaxCents),
          });
        }
      }
    }
  }

  const apitCents = toCents(input.apit);
  const creditsCents = toCents(input.credits);
  const netCents = taxPayableCents - apitCents - creditsCents;

  let finalBalanceCents = 0;
  let refundCents = 0;
  let position = 'NIL';

  if (netCents > 0) {
    finalBalanceCents = netCents;
    position = 'PAYABLE';
  } else if (netCents < 0) {
    refundCents = -netCents;
    position = 'REFUND';
  }

  return {
    totalGross: fromCents(totalGrossCents),
    otherAssessable: fromCents(otherAssessableCents),
    totalAssessable: fromCents(totalAssessableCents),
    employeeEPF: fromCents(employeeEpfCents),
    employerETF: fromCents(employerEtfCents),
    deductions: fromCents(qualifyingDeductionsCents),
    personalRelief: fromCents(personalReliefCents),
    taxableIncome: fromCents(taxableIncomeCents),
    taxPayable: fromCents(taxPayableCents),
    apit: fromCents(apitCents),
    credits: fromCents(creditsCents),
    finalBalance: fromCents(finalBalanceCents),
    refund: fromCents(refundCents),
    position,
    verified: isVerified,
    requiresVerification: !isVerified,
    assessmentYear: rules?.assessmentYear || input.assessmentYear || '',
    sourceUrl: rules?.sourceUrl || '',
    verifiedDate: rules?.verifiedDate || '',
    breakdown,
  };
}
