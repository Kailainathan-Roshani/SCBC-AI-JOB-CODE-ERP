import { describe, it, expect } from 'vitest';
import {
  computeLineAmounts,
  calculateVatSummary,
  computeVatDueDate,
  buildMonthlySeries,
  getPeriodBounds,
} from '../utils/vatEngine';
import {
  validateCompanyForm,
  validateClientForm,
  validateVatRegistrationForm,
  validateSaleForm,
  validatePurchaseForm,
  isValidEmail,
  isValidPhone,
} from '../utils/validators';
import { formatLKR, getStatusBadgeClass } from '../utils/formatters';
import { validateUploadFile } from '../firebase/storageService';

describe('VAT Calculation Engine (Sri Lankan VAT Formula)', () => {
  it('computes line VAT and total accurately with configurable rate', () => {
    const res = computeLineAmounts(100000, 18);
    expect(res.taxableAmount).toBe(100000);
    expect(res.vatRate).toBe(18);
    expect(res.vatAmount).toBe(18000);
    expect(res.totalAmount).toBe(118000);
  });

  it('computes VAT Payable = Output VAT - Eligible Input VAT and ignores ineligible Input VAT', () => {
    const sales = [
      { companyId: 'c1', invoiceDate: '2026-12-05', taxableAmount: 500000, vatRate: 18, vatAmount: 90000 },
      { companyId: 'c1', invoiceDate: '2026-12-10', taxableAmount: 200000, vatRate: 0, vatAmount: 0 },
    ];
    const purchases = [
      {
        companyId: 'c1',
        invoiceDate: '2026-12-07',
        taxableAmount: 200000,
        vatRate: 18,
        vatAmount: 36000,
        inputVatEligible: true,
      },
      {
        companyId: 'c1',
        invoiceDate: '2026-12-08',
        taxableAmount: 100000,
        vatRate: 18,
        vatAmount: 18000,
        inputVatEligible: false,
      },
    ];

    const summary = calculateVatSummary({
      sales,
      purchases,
      companyId: 'c1',
      periodType: 'monthly',
      periodKey: '2026-12',
    });

    expect(summary.totalSalesTaxable).toBe(700000);
    expect(summary.standardRatedSales).toBe(500000);
    expect(summary.zeroOrExemptSales).toBe(200000);
    expect(summary.outputVat).toBe(90000);
    expect(summary.eligibleInputVat).toBe(36000);
    expect(summary.ineligibleInputVat).toBe(18000);
    expect(summary.vatPayable).toBe(54000); // 90000 - 36000
    expect(summary.excessInputCredit).toBe(0);
  });

  it('computes Excess Input Credit when Eligible Input VAT exceeds Output VAT', () => {
    const sales = [
      { companyId: 'c1', invoiceDate: '2026-11-12', taxableAmount: 100000, vatRate: 18, vatAmount: 18000 },
    ];
    const purchases = [
      {
        companyId: 'c1',
        invoiceDate: '2026-11-15',
        taxableAmount: 300000,
        vatRate: 18,
        vatAmount: 54000,
        inputVatEligible: true,
      },
    ];
    const summary = calculateVatSummary({
      sales,
      purchases,
      companyId: 'c1',
      periodType: 'monthly',
      periodKey: '2026-11',
    });

    expect(summary.vatPayable).toBe(0);
    expect(summary.excessInputCredit).toBe(36000);
  });

  it('handles quarterly period bounds and IRD 20th-day due dates', () => {
    expect(getPeriodBounds('quarterly', '2026-Q4')).toEqual({
      start: '2026-10-01',
      end: '2026-12-31',
      year: 2026,
      endMonth: 12,
    });
    expect(computeVatDueDate('monthly', '2026-12', 20)).toBe('2027-01-20');
    expect(computeVatDueDate('quarterly', '2026-Q2', 20)).toBe('2026-07-20');
  });

  it('builds 6-month chart series accurately', () => {
    const nowKey = new Date().toISOString().slice(0, 7);
    const series = buildMonthlySeries(
      [{ invoiceDate: `${nowKey}-05`, totalAmount: 118000, vatAmount: 18000 }],
      [{ invoiceDate: `${nowKey}-06`, totalAmount: 59000, vatAmount: 9000, inputVatEligible: true }],
      [],
      6
    );
    expect(series).toHaveLength(6);
    const current = series[series.length - 1];
    expect(current.sales).toBe(118000);
    expect(current.purchases).toBe(59000);
    expect(current.outputVat).toBe(18000);
    expect(current.inputVat).toBe(9000);
    expect(current.vatPayable).toBe(9000);
  });
});

describe('Validators & Duplicate Prevention', () => {
  it('validates email and Sri Lankan phone formats', () => {
    expect(isValidEmail('finance@ctfv.lk')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidPhone('+94 11 234 5678')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
  });

  it('prevents duplicate company registration numbers and names', () => {
    const existing = [
      { id: '1', registrationNumber: 'PV 1001', companyName: 'Serendib Co' },
    ];
    const errs = validateCompanyForm(
      {
        registrationNumber: 'pv 1001',
        companyName: 'Serendib Co',
        businessAddress: 'Colombo',
        contactNumber: '0112345678',
        email: 'a@b.lk',
        companyType: 'Private Limited',
        registrationDate: '2026-01-01',
        status: 'Active',
      },
      existing
    );
    expect(errs.registrationNumber).toBeTruthy();
    expect(errs.companyName).toBeTruthy();
  });

  it('validates clients, VAT registrations, sales, and purchases', () => {
    expect(
      Object.keys(
        validateClientForm(
          {
            clientName: 'Client A',
            contactNumber: '0771234567',
            email: 'client@lk.com',
            address: 'Kandy',
            companyId: 'c1',
            status: 'Active',
          },
          []
        )
      )
    ).toHaveLength(0);

    const vatErrs = validateVatRegistrationForm(
      {
        vatNumber: '114567890-7000',
        companyId: 'c1',
        registrationDate: '2026-05-01',
        effectiveDate: '2026-04-01',
        status: 'Active',
      },
      []
    );
    expect(vatErrs.effectiveDate).toBeTruthy();

    const saleErrs = validateSaleForm(
      {
        companyId: 'c1',
        invoiceNumber: 'SINV-1',
        invoiceDate: '2026-12-01',
        customerName: 'Buyer',
        taxableAmount: -100,
        vatRate: 18,
      },
      []
    );
    expect(saleErrs.taxableAmount).toBeTruthy();

    expect(
      Object.keys(
        validatePurchaseForm(
          {
            companyId: 'c1',
            invoiceNumber: 'PINV-1',
            invoiceDate: '2026-12-01',
            supplierName: 'Supplier Ltd',
            taxableAmount: 5000,
            vatRate: 18,
          },
          []
        )
      )
    ).toHaveLength(0);
  });
});

describe('Formatters & File Validation', () => {
  it('formats LKR currency and status badges', () => {
    expect(formatLKR(1500)).toContain('1,500.00');
    expect(getStatusBadgeClass('Paid')).toBe('ok');
    expect(getStatusBadgeClass('Pending')).toBe('warn');
    expect(getStatusBadgeClass('Overdue')).toBe('bad');
  });

  it('rejects oversized or unsupported files before upload', () => {
    expect(validateUploadFile({ name: 'test.exe', size: 100, type: 'application/x-msdownload' })).toBeTruthy();
    expect(validateUploadFile({ name: 'big.pdf', size: 20 * 1024 * 1024, type: 'application/pdf' })).toBeTruthy();
    expect(validateUploadFile({ name: 'cert.pdf', size: 1024, type: 'application/pdf' })).toBeNull();
  });
});
