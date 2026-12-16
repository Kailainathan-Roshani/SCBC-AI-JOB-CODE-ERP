/**
 * Sri Lankan VAT Legislation & Configurable Calculation Engine
 * Reference: Value Added Tax Act No. 14 of 2002 (as amended) - Inland Revenue Department (IRD)
 * Note: Rates are configurable in Firestore `vatSettings` and never hardcoded inside modules.
 */

export const DEFAULT_VAT_CONFIG = {
  legislationName: 'Sri Lanka VAT Act No. 14 of 2002 (as amended)',
  currency: 'LKR',
  irdReturnDueDay: 20, // 20th of the month following the taxable period
  registrationThresholdAnnualLKR: 60000000, // LKR 60M threshold reference
  defaultFilingFrequency: 'monthly',
  rates: [
    {
      id: 'sl-standard',
      code: 'STD',
      label: 'Standard Rate (Sri Lanka)',
      rate: 18,
      category: 'Standard Rated',
      active: true,
      isDefault: true,
      description: 'Standard domestic taxable supply of goods and services.',
    },
    {
      id: 'sl-zero-export',
      code: 'ZR',
      label: 'Zero-Rated Supply (Exports)',
      rate: 0,
      category: 'Zero-Rated',
      active: true,
      isDefault: false,
      description: 'Exports of goods & qualifying international services.',
    },
    {
      id: 'sl-exempt',
      code: 'EX',
      label: 'Exempt Supply',
      rate: 0,
      category: 'Exempt',
      active: true,
      isDefault: false,
      description: 'VAT-exempt supplies under First Schedule.',
    },
  ],
};

export function roundMoney(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function computeLineAmounts(taxableAmount, vatRatePercent) {
  const taxable = roundMoney(taxableAmount);
  const rate = Number(vatRatePercent);
  const safeRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;
  const vatAmount = roundMoney((taxable * safeRate) / 100);
  const totalAmount = roundMoney(taxable + vatAmount);
  return { taxableAmount: taxable, vatRate: safeRate, vatAmount, totalAmount };
}

export function getPeriodBounds(periodType, periodKey) {
  // Monthly: periodKey = 'YYYY-MM'
  // Quarterly: periodKey = 'YYYY-Q1' | 'YYYY-Q2' | 'YYYY-Q3' | 'YYYY-Q4'
  if (periodType === 'quarterly') {
    const match = /^(\d{4})-Q([1-4])$/.exec(String(periodKey || ''));
    if (!match) return null;
    const year = Number(match[1]);
    const q = Number(match[2]);
    const startMonth = (q - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    const lastDay = new Date(year, endMonth, 0).getDate();
    return {
      start: `${year}-${String(startMonth).padStart(2, '0')}-01`,
      end: `${year}-${String(endMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
      year,
      endMonth,
    };
  }

  const match = /^(\d{4})-(\d{2})$/.exec(String(periodKey || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${String(month).padStart(2, '0')}-01`,
    end: `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    year,
    endMonth: month,
  };
}

export function computeVatDueDate(periodType, periodKey, dueDay = 20) {
  const bounds = getPeriodBounds(periodType, periodKey);
  if (!bounds) return '';
  let dueYear = bounds.year;
  let dueMonth = bounds.endMonth + 1;
  if (dueMonth > 12) {
    dueMonth = 1;
    dueYear += 1;
  }
  const safeDay = Math.min(28, Math.max(1, Number(dueDay) || 20));
  return `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function calculateVatSummary({
  sales = [],
  purchases = [],
  companyId = 'ALL',
  periodType = 'monthly',
  periodKey = '',
}) {
  const bounds = periodKey ? getPeriodBounds(periodType, periodKey) : null;

  const filteredSales = sales.filter((s) => {
    if (companyId && companyId !== 'ALL' && s.companyId !== companyId) return false;
    if (bounds && s.invoiceDate) {
      return s.invoiceDate >= bounds.start && s.invoiceDate <= bounds.end;
    }
    return true;
  });

  const filteredPurchases = purchases.filter((p) => {
    if (companyId && companyId !== 'ALL' && p.companyId !== companyId) return false;
    if (bounds && p.invoiceDate) {
      return p.invoiceDate >= bounds.start && p.invoiceDate <= bounds.end;
    }
    return true;
  });

  let totalSalesTaxable = 0;
  let standardRatedSales = 0;
  let zeroOrExemptSales = 0;
  let outputVat = 0;

  const salesRateBreakdown = {};

  for (const s of filteredSales) {
    const taxable = roundMoney(s.taxableAmount);
    const vat = roundMoney(s.vatAmount);
    const rate = Number(s.vatRate) || 0;
    totalSalesTaxable = roundMoney(totalSalesTaxable + taxable);
    outputVat = roundMoney(outputVat + vat);
    if (rate > 0) {
      standardRatedSales = roundMoney(standardRatedSales + taxable);
    } else {
      zeroOrExemptSales = roundMoney(zeroOrExemptSales + taxable);
    }
    const key = `${rate}%`;
    if (!salesRateBreakdown[key]) {
      salesRateBreakdown[key] = { rate, count: 0, taxable: 0, vat: 0 };
    }
    salesRateBreakdown[key].count += 1;
    salesRateBreakdown[key].taxable = roundMoney(salesRateBreakdown[key].taxable + taxable);
    salesRateBreakdown[key].vat = roundMoney(salesRateBreakdown[key].vat + vat);
  }

  let totalPurchasesTaxable = 0;
  let totalInputVat = 0;
  let eligibleInputVat = 0;
  let ineligibleInputVat = 0;

  for (const p of filteredPurchases) {
    const taxable = roundMoney(p.taxableAmount);
    const vat = roundMoney(p.vatAmount);
    const eligible = p.inputVatEligible !== false;
    totalPurchasesTaxable = roundMoney(totalPurchasesTaxable + taxable);
    totalInputVat = roundMoney(totalInputVat + vat);
    if (eligible) {
      eligibleInputVat = roundMoney(eligibleInputVat + vat);
    } else {
      ineligibleInputVat = roundMoney(ineligibleInputVat + vat);
    }
  }

  // Core statutory formula: VAT Payable = Output VAT - Eligible Input VAT
  const netVat = roundMoney(outputVat - eligibleInputVat);
  const vatPayable = netVat > 0 ? netVat : 0;
  const excessInputCredit = netVat < 0 ? roundMoney(Math.abs(netVat)) : 0;

  return {
    salesCount: filteredSales.length,
    purchasesCount: filteredPurchases.length,
    totalSalesTaxable,
    standardRatedSales,
    zeroOrExemptSales,
    totalSalesGross: roundMoney(totalSalesTaxable + outputVat),
    outputVat,
    totalPurchasesTaxable,
    totalPurchasesGross: roundMoney(totalPurchasesTaxable + totalInputVat),
    totalInputVat,
    eligibleInputVat,
    ineligibleInputVat,
    netVat,
    vatPayable,
    excessInputCredit,
    salesRateBreakdown: Object.values(salesRateBreakdown),
    matchedSales: filteredSales,
    matchedPurchases: filteredPurchases,
  };
}

export function buildMonthlySeries(sales = [], purchases = [], payments = [], months = 6) {
  const now = new Date();
  const keys = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    keys.push({ key, label });
  }

  // Also include any historical months present in data if within recent range, or always render trailing N months
  const map = {};
  for (const k of keys) {
    map[k.key] = {
      month: k.label,
      key: k.key,
      sales: 0,
      purchases: 0,
      outputVat: 0,
      inputVat: 0,
      vatPayable: 0,
      paidVat: 0,
    };
  }

  for (const s of sales) {
    const mk = String(s.invoiceDate || '').slice(0, 7);
    if (map[mk]) {
      map[mk].sales = roundMoney(map[mk].sales + Number(s.totalAmount || s.taxableAmount || 0));
      map[mk].outputVat = roundMoney(map[mk].outputVat + Number(s.vatAmount || 0));
    }
  }

  for (const p of purchases) {
    const mk = String(p.invoiceDate || '').slice(0, 7);
    if (map[mk]) {
      map[mk].purchases = roundMoney(
        map[mk].purchases + Number(p.totalAmount || p.taxableAmount || 0)
      );
      if (p.inputVatEligible !== false) {
        map[mk].inputVat = roundMoney(map[mk].inputVat + Number(p.vatAmount || 0));
      }
    }
  }

  for (const pay of payments) {
    const mk = String(pay.paymentDate || '').slice(0, 7);
    if (map[mk] && String(pay.status || '').toLowerCase() === 'paid') {
      map[mk].paidVat = roundMoney(map[mk].paidVat + Number(pay.amountPaid || 0));
    }
  }

  return keys.map((k) => {
    const row = map[k.key];
    row.vatPayable = Math.max(0, roundMoney(row.outputVat - row.inputVat));
    return row;
  });
}
