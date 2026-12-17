import { CTR_PROVISIONAL_FEE_SCHEDULE } from '../constants';

export function calculateCtrFees({
  entityType = 'private_limited',
  directorCount = 1,
  expeditedProcessing = false,
  discount = 0,
} = {}) {
  const schedule = CTR_PROVISIONAL_FEE_SCHEDULE;
  const baseFee = Number(
    schedule.baseByEntityType[entityType] ?? schedule.baseByEntityType.private_limited
  );

  const safeDirectorCount = Math.max(0, Math.floor(Number(directorCount) || 0));
  const extraDirectorsCount = Math.max(0, safeDirectorCount - schedule.includedDirectorsCount);
  const extraDirectorFee = extraDirectorsCount * schedule.extraDirectorFee;
  const expeditedFee = expeditedProcessing ? schedule.expeditedProcessingFee : 0;
  const governmentFee = Number(schedule.governmentFilingFee || 0);

  const subtotal = baseFee + extraDirectorFee + expeditedFee + governmentFee;
  const numericDiscount = Math.max(0, Number(discount) || 0);
  const appliedDiscount = Math.min(subtotal, numericDiscount);
  const totalFee = Math.max(0, subtotal - appliedDiscount);

  const breakdown = [
    {
      key: 'base',
      label: 'Corporate Tax Registration Base Fee',
      amount: baseFee,
    },
    ...(extraDirectorsCount > 0
      ? [
          {
            key: 'extra_directors',
            label: `Additional Director Processing (${extraDirectorsCount} extra)`,
            amount: extraDirectorFee,
          },
        ]
      : []),
    ...(expeditedProcessing
      ? [
          {
            key: 'expedited',
            label: 'Priority Processing Fee',
            amount: expeditedFee,
          },
        ]
      : []),
    ...(governmentFee > 0
      ? [
          {
            key: 'government',
            label: 'Statutory Filing Fee',
            amount: governmentFee,
          },
        ]
      : []),
    ...(appliedDiscount > 0
      ? [
          {
            key: 'discount',
            label: 'Approved Fee Adjustment / Discount',
            amount: -appliedDiscount,
          },
        ]
      : []),
  ];

  return {
    currency: schedule.currency,
    isProvisional: schedule.isProvisional,
    baseFee,
    includedDirectorsCount: schedule.includedDirectorsCount,
    directorCount: safeDirectorCount,
    extraDirectorsCount,
    extraDirectorFee,
    expeditedProcessing: Boolean(expeditedProcessing),
    expeditedFee,
    governmentFee,
    subtotal,
    discount: appliedDiscount,
    totalFee,
    breakdown,
  };
}
