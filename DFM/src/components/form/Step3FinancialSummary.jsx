import { Info } from 'lucide-react';
import { calculateFinancialSummary } from '../../utils/financialCalculations.js';
import { formatLkr } from '../../utils/formatters.js';

export default function Step3FinancialSummary({ transactions = [] }) {
  const summary = calculateFinancialSummary(transactions);

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div>
          <h6 className="mb-0 fw-semibold text-white">
            Step 3 — Automatic Financial Summary (Read-Only)
          </h6>
          <div className="small text-secondary">
            Totals are calculated directly from the transaction ledger in integer minor units (LKR cents)
            and cannot be manually overwritten.
          </div>
        </div>
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="scbc-summary-tile">
              <div className="scbc-summary-label">Total Income</div>
              <div className="scbc-summary-amount" style={{ color: '#10B981' }}>
                {formatLkr(summary.totalIncomeMinor)}
              </div>
              <div className="small text-secondary mt-2">
                {summary.incomeCount} Income transaction(s)
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="scbc-summary-tile">
              <div className="scbc-summary-label">Total Expenses</div>
              <div className="scbc-summary-amount" style={{ color: '#EF4444' }}>
                {formatLkr(summary.totalExpensesMinor)}
              </div>
              <div className="small text-secondary mt-2">
                {summary.expenseCount} Expense transaction(s)
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="scbc-summary-tile">
              <div className="scbc-summary-label">Net Cash Flow</div>
              <div
                className="scbc-summary-amount"
                style={{ color: summary.netCashFlowMinor < 0 ? '#EF4444' : '#22D3EE' }}
              >
                {formatLkr(summary.netCashFlowMinor)}
              </div>
              <div className="small text-secondary mt-2">
                Formula: Total Income − Total Expenses
              </div>
            </div>
          </div>
        </div>

        <div className="scbc-panel-secondary p-3 mb-3">
          <div className="d-flex align-items-center gap-2 mb-2">
            <Info size={16} className="text-info flex-shrink-0" />
            <span className="small fw-semibold text-white">
              Separate Bank Transfer Tracking (Excluded from Income &amp; Expenses)
            </span>
          </div>
          <p className="small text-secondary mb-3">
            Bank Deposits and Bank Withdrawals are recorded separately to prevent double-counting when
            funds move between cash and bank accounts. They are not included in Total Income or Total
            Expenses.
          </p>

          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <div className="small text-secondary">Bank Deposits ({summary.bankDepositCount})</div>
              <div className="fw-semibold text-white scbc-amount-cell">
                {formatLkr(summary.totalBankDepositsMinor)}
              </div>
            </div>
            <div className="col-12 col-sm-6">
              <div className="small text-secondary">Bank Withdrawals ({summary.bankWithdrawalCount})</div>
              <div className="fw-semibold text-white scbc-amount-cell">
                {formatLkr(summary.totalBankWithdrawalsMinor)}
              </div>
            </div>
          </div>
        </div>

        <div className="small text-secondary">
          Total valid ledger entries: <strong className="text-white">{summary.transactionCount}</strong>
          {summary.invalidRowCount > 0 && (
            <span className="text-danger ms-2">
              ({summary.invalidRowCount} row(s) require valid amount/type corrections in Step 2)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
