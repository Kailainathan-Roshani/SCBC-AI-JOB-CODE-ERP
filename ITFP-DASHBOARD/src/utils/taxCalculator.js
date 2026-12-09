export function calculateTax(input, rules) {
  const result = { totalGross: input.totalGross || 0, otherAssessable: input.otherAssessable || 0, totalAssessable: 0, deductions: input.deductions || 0, personalRelief: 0, taxableIncome: 0, taxPayable: 0, apit: input.apit || 0, credits: input.credits || 0, finalBalance: 0, refund: 0, verified: Boolean(rules && rules.verified), breakdown: [] };
  result.totalAssessable = result.totalGross + result.otherAssessable;
  result.personalRelief = rules ? (rules.personalRelief || 0) : 0;
  result.taxableIncome = Math.max(0, result.totalAssessable - (result.deductions + result.personalRelief));
  if (rules && rules.verified && Array.isArray(rules.slabs)) {
    let tax = 0;
    for (const slab of rules.slabs) {
      const from = slab.from || 0; const to = slab.to === null || slab.to === undefined ? Infinity : slab.to; const rate = slab.rate || 0;
      const slice = Math.max(0, Math.min(result.taxableIncome, to) - from);
      if (slice > 0) { const slabTax = slice * rate; tax += slabTax; result.breakdown.push({ from, to: to === Infinity ? 'Above' : to, rate, amount: slice, tax: slabTax }); }
    }
    result.taxPayable = tax;
  }
  result.finalBalance = result.taxPayable - result.apit - result.credits;
  if (result.finalBalance < 0) { result.refund = -result.finalBalance; result.finalBalance = 0; }
  return result;
}