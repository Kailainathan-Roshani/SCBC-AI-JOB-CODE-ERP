import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateFinancialSummary,
  detectPotentialDuplicateTransactions,
  formatLkrFromMinor,
  hydrateTransactionsForForm,
  normalizeTransactionsForStorage,
  parseLkrToMinor,
  verifySummaryMatchesLedger,
} from '../utils/financialCalculations.js';

describe('DFM Financial Calculations (Minor-Unit LKR Arithmetic)', () => {
  it('parses valid LKR amounts into exact integer minor units without floating-point drift', () => {
    assert.deepEqual(parseLkrToMinor('0.10'), { ok: true, minor: 10, normalizedInput: '0.10' });
    assert.deepEqual(parseLkrToMinor('19.99'), { ok: true, minor: 1999, normalizedInput: '19.99' });
    assert.deepEqual(parseLkrToMinor('1,250,450.5'), {
      ok: true,
      minor: 125045050,
      normalizedInput: '1250450.50',
    });
    assert.deepEqual(parseLkrToMinor('LKR 500'), { ok: true, minor: 50000, normalizedInput: '500.00' });
    assert.deepEqual(parseLkrToMinor('0'), { ok: true, minor: 0, normalizedInput: '0.00' });
    assert.deepEqual(parseLkrToMinor(0), { ok: true, minor: 0, normalizedInput: '0.00' });
  });

  it('rejects negative, invalid, NaN, Infinity, and >2 decimal place amounts', () => {
    assert.equal(parseLkrToMinor('-100.00').ok, false);
    assert.equal(parseLkrToMinor(-5).ok, false);
    assert.equal(parseLkrToMinor('12.345').ok, false);
    assert.equal(parseLkrToMinor('abc').ok, false);
    assert.equal(parseLkrToMinor('').ok, false);
    assert.equal(parseLkrToMinor(NaN).ok, false);
    assert.equal(parseLkrToMinor(Infinity).ok, false);
    assert.equal(parseLkrToMinor('1e5').ok, false);
  });

  it('computes 0.10 + 0.20 = 0.30 exactly without IEEE-754 error', () => {
    const summary = calculateFinancialSummary([
      { id: '1', type: 'Income', amountInput: '0.10' },
      { id: '2', type: 'Income', amountInput: '0.20' },
    ]);
    assert.equal(summary.totalIncomeMinor, 30);
    assert.equal(summary.totalIncome, 0.3);
    assert.equal(formatLkrFromMinor(summary.totalIncomeMinor), 'LKR 0.30');
  });

  it('calculates Income, Expenses, and Net Cash Flow accurately', () => {
    const summary = calculateFinancialSummary([
      { id: '1', type: 'Income', category: 'Sales', amountInput: '150000.50' },
      { id: '2', type: 'Income', category: 'Sales', amountInput: '24999.50' },
      { id: '3', type: 'Expense', category: 'Rent', amountInput: '45000.00' },
      { id: '4', type: 'Expense', category: 'Utilities', amountInput: '12345.75' },
    ]);

    assert.equal(summary.totalIncomeMinor, 17500000);
    assert.equal(summary.totalExpensesMinor, 5734575);
    assert.equal(summary.netCashFlowMinor, 11765425);
    assert.equal(formatLkrFromMinor(summary.totalIncomeMinor), 'LKR 175,000.00');
    assert.equal(formatLkrFromMinor(summary.totalExpensesMinor), 'LKR 57,345.75');
    assert.equal(formatLkrFromMinor(summary.netCashFlowMinor), 'LKR 117,654.25');
    assert.equal(summary.transactionCount, 4);
  });

  it('handles zero values and empty ledger cleanly', () => {
    const empty = calculateFinancialSummary([]);
    assert.equal(empty.totalIncomeMinor, 0);
    assert.equal(empty.totalExpensesMinor, 0);
    assert.equal(empty.netCashFlowMinor, 0);
    assert.equal(empty.transactionCount, 0);

    const zeros = calculateFinancialSummary([
      { id: 'z1', type: 'Income', amountInput: '0.00' },
      { id: 'z2', type: 'Expense', amountInput: '0.00' },
    ]);
    assert.equal(zeros.totalIncomeMinor, 0);
    assert.equal(zeros.totalExpensesMinor, 0);
    assert.equal(zeros.netCashFlowMinor, 0);
    assert.equal(zeros.transactionCount, 2);
  });

  it('supports negative Net Cash Flow when expenses exceed income', () => {
    const summary = calculateFinancialSummary([
      { id: '1', type: 'Income', amountInput: '10000.00' },
      { id: '2', type: 'Expense', amountInput: '27550.25' },
    ]);
    assert.equal(summary.netCashFlowMinor, -1755025);
    assert.equal(formatLkrFromMinor(summary.netCashFlowMinor), '-LKR 17,550.25');
  });

  it('excludes Bank Deposit and Bank Withdrawal from Income and Expenses (prevents double-counting)', () => {
    const summary = calculateFinancialSummary([
      { id: '1', type: 'Income', category: 'Sales', amountInput: '100000.00' },
      { id: '2', type: 'Bank Deposit', category: 'Other', amountInput: '100000.00' },
      { id: '3', type: 'Bank Withdrawal', category: 'Other', amountInput: '25000.00' },
      { id: '4', type: 'Expense', category: 'Purchases', amountInput: '20000.00' },
    ]);

    assert.equal(summary.totalIncomeMinor, 10000000);
    assert.equal(summary.totalExpensesMinor, 2000000);
    assert.equal(summary.netCashFlowMinor, 8000000);
    assert.equal(summary.totalBankDepositsMinor, 10000000);
    assert.equal(summary.totalBankWithdrawalsMinor, 2500000);
    assert.equal(summary.incomeCount, 1);
    assert.equal(summary.expenseCount, 1);
    assert.equal(summary.bankDepositCount, 1);
    assert.equal(summary.bankWithdrawalCount, 1);
    assert.equal(summary.transactionCount, 4);
  });

  it('recalculates accurately on transaction addition, modification, and removal', () => {
    const base = [
      { id: 'a', type: 'Income', amountInput: '5000.00' },
      { id: 'b', type: 'Expense', amountInput: '1500.00' },
    ];
    assert.equal(calculateFinancialSummary(base).netCashFlowMinor, 350000);

    const added = [...base, { id: 'c', type: 'Income', amountInput: '2500.50' }];
    assert.equal(calculateFinancialSummary(added).netCashFlowMinor, 600050);

    const modified = added.map((tx) =>
      tx.id === 'b' ? { ...tx, amountInput: '3000.25' } : tx
    );
    assert.equal(calculateFinancialSummary(modified).netCashFlowMinor, 450025);

    const removed = modified.filter((tx) => tx.id !== 'a');
    assert.equal(calculateFinancialSummary(removed).netCashFlowMinor, -49975);
  });

  it('detects tampered or mismatched stored summaries during verification', () => {
    const rawRows = normalizeTransactionsForStorage([
      {
        id: 'tx1',
        transactionDate: '2026-12-01',
        type: 'Income',
        category: 'Sales',
        referenceNumber: 'INV-001',
        description: 'Daily counter sales',
        amountInput: '50000.00',
        paymentMethod: 'Cash',
      },
      {
        id: 'tx2',
        transactionDate: '2026-12-01',
        type: 'Expense',
        category: 'Utilities',
        referenceNumber: 'PV-001',
        description: 'Electricity bill',
        amountInput: '5000.00',
        paymentMethod: 'Bank Transfer',
      },
    ]);

    const authenticSummary = calculateFinancialSummary(rawRows);
    const validCheck = verifySummaryMatchesLedger(authenticSummary, rawRows);
    assert.equal(validCheck.valid, true);
    assert.equal(validCheck.mismatches.length, 0);

    // Simulate tampered summary
    const tampered = { ...authenticSummary, totalExpensesMinor: 100000, netCashFlowMinor: 4900000 };
    const tamperedCheck = verifySummaryMatchesLedger(tampered, rawRows);
    assert.equal(tamperedCheck.valid, false);
    assert.ok(tamperedCheck.mismatches.length >= 2);
  });

  it('detects potential duplicate transactions safely', () => {
    const dups = detectPotentialDuplicateTransactions([
      {
        id: '1',
        transactionDate: '2026-12-01',
        type: 'Expense',
        category: 'Rent',
        referenceNumber: 'PV-100',
        amountInput: '40000.00',
      },
      {
        id: '2',
        transactionDate: '2026-12-01',
        type: 'Expense',
        category: 'Rent',
        referenceNumber: 'pv-100',
        amountInput: '40000',
      },
      {
        id: '3',
        transactionDate: '2026-12-02',
        type: 'Expense',
        category: 'Rent',
        referenceNumber: 'PV-101',
        amountInput: '40000.00',
      },
    ]);
    assert.deepEqual(dups, [0, 1]);
  });

  it('round-trips storage normalization and form hydration preserving exact amounts', () => {
    const formRows = [
      {
        id: 'r1',
        transactionDate: '2026-12-05',
        type: 'Income',
        category: 'Sales',
        referenceNumber: 'INV-99',
        description: 'Service fee',
        amountInput: '12345.67',
        paymentMethod: 'Cheque',
      },
    ];
    const stored = normalizeTransactionsForStorage(formRows);
    assert.equal(stored[0].amountMinor, 1234567);
    assert.equal(stored[0].amount, 12345.67);

    const hydrated = hydrateTransactionsForForm(stored);
    assert.equal(hydrated[0].amountInput, '12345.67');
  });
});
