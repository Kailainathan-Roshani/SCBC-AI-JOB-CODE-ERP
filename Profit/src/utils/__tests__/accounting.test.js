import { describe, expect, it } from 'vitest';
import { buildMonthlySeries, buildRecentTransactions } from '../dashboardMetrics';
import { calculatePnL, isWithinDateRange } from '../pnlCalculator';
import {
  calculateTradeTotals,
  validateAddress,
  validateCompanyName,
  validateDate,
  validateEmail,
  validateName,
  validateNic,
  validateNonNegativeNumber,
  validatePassword,
  validatePhone,
  validatePostalCode,
  validatePositiveNumber,
  validateSelection,
} from '../validators';
import { getPeriodRange, roundMoney } from '../formatters';

describe('Financial & Accounting Calculations', () => {
  it('computes Profit & Loss without double-counting Sales vs Income or Purchases vs Expenses', () => {
    const result = calculatePnL({
      sales: [
        { salesDate: '2026-12-01', totalAmount: 1500, paymentStatus: 'Paid' },
        { salesDate: '2026-12-02', totalAmount: 500, paymentStatus: 'Pending' },
        { salesDate: '2026-12-03', totalAmount: 9999, paymentStatus: 'Cancelled' },
      ],
      incomes: [
        { incomeDate: '2026-12-04', category: 'Consulting Revenue', amount: 800 },
        { incomeDate: '2026-11-15', category: 'Interest Income', amount: 200 },
      ],
      purchases: [
        { purchaseDate: '2026-12-01', totalAmount: 900, paymentStatus: 'Paid' },
        { purchaseDate: '2026-12-05', totalAmount: 1000, paymentStatus: 'Cancelled' },
      ],
      expenses: [
        { expenseDate: '2026-12-02', category: 'Rent & Lease', amount: 600 },
        { expenseDate: '2026-12-06', category: 'Utilities', amount: 150 },
      ],
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(result.totalSales).toBe(2000);
    expect(result.totalIncome).toBe(800);
    expect(result.totalRevenue).toBe(2800);
    expect(result.costOfGoodsSold).toBe(900);
    expect(result.grossProfit).toBe(1900);
    expect(result.totalExpenses).toBe(750);
    expect(result.netProfit).toBe(1150);
    expect(result.netLoss).toBe(0);
  });

  it('reports Net Loss accurately when expenses and COGS exceed revenue', () => {
    const result = calculatePnL({
      sales: [{ salesDate: '2026-12-01', totalAmount: 400, paymentStatus: 'Paid' }],
      incomes: [],
      purchases: [{ purchaseDate: '2026-12-01', totalAmount: 300, paymentStatus: 'Paid' }],
      expenses: [{ expenseDate: '2026-12-02', category: 'Payroll & Salaries', amount: 500 }],
    });

    expect(result.totalRevenue).toBe(400);
    expect(result.grossProfit).toBe(100);
    expect(result.netProfit).toBe(0);
    expect(result.netLoss).toBe(400);
  });

  it('computes Trade subtotal, discount, tax, and total accurately', () => {
    const totals = calculateTradeTotals({
      quantity: 4,
      unitPrice: 250,
      discount: 100,
      taxRate: 10,
    });

    expect(totals.subtotal).toBe(1000);
    expect(totals.discount).toBe(100);
    expect(totals.taxableBase).toBe(900);
    expect(totals.taxAmount).toBe(90);
    expect(totals.totalAmount).toBe(990);
  });

  it('validates numbers, emails, and date ranges cleanly', () => {
    expect(validatePositiveNumber('0', 'Amount')).toContain('greater than zero');
    expect(validatePositiveNumber('25.5', 'Amount')).toBeNull();
    expect(validateNonNegativeNumber('-1', 'Tax')).toContain('cannot be negative');
    expect(validateEmail('bad-email')).toContain('valid email');
    expect(validateEmail('cfo@aurelia.com')).toBeNull();
    expect(isWithinDateRange('2026-12-10', '2026-12-01', '2026-12-31')).toBe(true);
    expect(isWithinDateRange('2026-11-30', '2026-12-01', '2026-12-31')).toBe(false);
    expect(roundMoney(10.005)).toBe(10.01);
    expect(getPeriodRange('all_time')).toEqual({ startDate: '', endDate: '' });
  });

  it('builds chronological monthly series and recent transactions without cancelled entries in charts', () => {
    const monthly = buildMonthlySeries({
      sales: [
        { salesDate: '2026-11-10', totalAmount: 1000, paymentStatus: 'Paid' },
        { salesDate: '2026-12-05', totalAmount: 2000, paymentStatus: 'Paid' },
        { salesDate: '2026-12-06', totalAmount: 5000, paymentStatus: 'Cancelled' },
      ],
      incomes: [{ incomeDate: '2026-12-01', amount: 500 }],
      expenses: [{ expenseDate: '2026-11-20', amount: 400 }],
      purchases: [{ purchaseDate: '2026-12-02', totalAmount: 800, paymentStatus: 'Paid' }],
    });

    expect(monthly).toHaveLength(2);
    expect(monthly[0]).toMatchObject({ monthKey: '2026-11', income: 1000, expense: 400, net: 600 });
    expect(monthly[1]).toMatchObject({ monthKey: '2026-12', income: 2500, expense: 800, net: 1700 });

    const recent = buildRecentTransactions({
      incomes: [{ incomeId: 'INC-1', title: 'Consulting', incomeDate: '2026-12-01', amount: 500 }],
      expenses: [{ expenseId: 'EXP-1', title: 'Rent', expenseDate: '2026-12-09', amount: 300 }],
      sales: [],
      purchases: [],
    });

    expect(recent).toHaveLength(2);
    expect(recent[0].recordId).toBe('EXP-1');
    expect(recent[1].recordId).toBe('INC-1');
  });
});

describe('Form input validation', () => {
  it('accepts only the two supported Sri Lankan NIC formats and phone format', () => {
    expect(validateNic('200012345678')).toBeNull();
    expect(validateNic('123456789V')).toBeNull();
    expect(validateNic('123456789x')).toBeNull();
    expect(validateNic('123 456 789V')).toContain('12 digits or 9 digits');
    expect(validatePhone('0712345678')).toBeNull();
    expect(validatePhone('+94712345678')).toContain('exactly 10 digits');
    expect(validatePhone('0612345678')).toContain('start with 07');
  });

  it('validates emails, English/Tamil names, company names, and addresses', () => {
    expect(validateEmail('person@example.co.uk')).toBeNull();
    expect(validateEmail('person @example.com')).toContain('valid email');
    expect(validateName('Nimal Perera')).toBeNull();
    expect(validateName('தமிழ் பெயர்')).toBeNull();
    expect(validateName('Nimal2')).toContain('English or Tamil letters');
    expect(validateName(' Nimal')).toContain('English or Tamil letters');
    expect(validateCompanyName('Aurelia & Sons Ltd.')).toBeNull();
    expect(validateCompanyName('Aurelia@Ltd')).toContain('unsupported characters');
    expect(validateAddress('12 Main Street, Colombo.')).toBeNull();
    expect(validateAddress('AB')).toContain('at least 5 characters');
    expect(validateAddress('Main St <script>')).toContain('basic punctuation');
  });

  it('checks actual dates, postal codes, passwords, and dropdown values', () => {
    expect(validateDate('2024-02-29')).toBeNull();
    expect(validateDate('2025-02-29')).toContain('valid date');
    expect(validatePostalCode('00100')).toBeNull();
    expect(validatePostalCode('1000A')).toContain('exactly 5 digits');
    expect(validatePassword('StrongPass1!')).toBeNull();
    expect(validatePassword('weak1!')).toContain('at least 8 characters');
    expect(validatePassword('lowercase1!')).toContain('uppercase letter');
    expect(validatePassword('NoSpecial123')).toContain('special character');
    expect(validateSelection('Cash', ['Cash', 'Bank'], 'Payment Method')).toBeNull();
    expect(validateSelection('Select...', ['Cash', 'Bank'], 'Payment Method')).toContain('valid');
  });
});
