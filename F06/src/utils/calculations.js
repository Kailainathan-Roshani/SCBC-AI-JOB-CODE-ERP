import { roundMoney, toNumber } from './formatters';

export function allocationConsideration(shares, shareValue) {
  return roundMoney(toNumber(shares) * toNumber(shareValue));
}

export function sumAllocatedShares(allocations = []) {
  return allocations.reduce((sum, row) => sum + toNumber(row.sharesAllocated), 0);
}

export function computeCapital({ shareIssue, allocations = [], previousStatedCapital = 0 } = {}) {
  const price = toNumber(shareIssue?.shareValue);
  const issuedShares = toNumber(shareIssue?.totalSharesIssued);
  const totalAllocated = sumAllocatedShares(allocations);
  const newlyIssuedShareValue = roundMoney(issuedShares * price);
  const totalNewCapital = roundMoney(
    allocations.reduce((sum, row) => sum + allocationConsideration(row.sharesAllocated, price), 0)
  );
  const previous = roundMoney(previousStatedCapital);
  const updatedStatedCapital = roundMoney(previous + totalNewCapital);
  const unallocated = issuedShares - totalAllocated;
  const allocationPercent = issuedShares > 0 ? Math.min(100, (totalAllocated / issuedShares) * 100) : 0;

  return {
    price,
    issuedShares,
    totalAllocated,
    unallocated,
    allocationPercent,
    previousStatedCapital: previous,
    newlyIssuedShareValue,
    totalNewCapital,
    updatedStatedCapital,
  };
}

export function shareholderAllocationSummary(shareholders = [], allocations = [], shareValue = 0) {
  return shareholders.map((holder) => {
    const rows = allocations.filter((row) => row.shareholderId === holder.id);
    const shares = sumAllocatedShares(rows);
    return {
      ...holder,
      shares,
      consideration: allocationConsideration(shares, shareValue),
    };
  });
}
