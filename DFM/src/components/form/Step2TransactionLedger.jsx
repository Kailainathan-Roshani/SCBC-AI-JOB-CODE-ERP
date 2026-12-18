import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import {
  PAYMENT_METHODS,
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
} from '../../constants/dfmConstants.js';
import {
  calculateFinancialSummary,
  detectPotentialDuplicateTransactions,
} from '../../utils/financialCalculations.js';
import { formatLkr } from '../../utils/formatters.js';

export default function Step2TransactionLedger({
  transactions = [],
  monitoringStartDate = '',
  monitoringEndDate = '',
  formError = null,
  rowErrors = {},
  onAddRow,
  onUpdateRow,
  onRemoveRow,
  disabled = false,
}) {
  const summary = calculateFinancialSummary(transactions);
  const duplicateIndices = detectPotentialDuplicateTransactions(transactions);
  const duplicateSet = new Set(duplicateIndices);

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div>
          <h6 className="mb-0 fw-semibold text-white">
            Step 2 — Daily Transactions Ledger
          </h6>
          <div className="small text-secondary">
            Record each transaction within the selected monitoring period
            {monitoringStartDate && monitoringEndDate
              ? ` (${monitoringStartDate} to ${monitoringEndDate})`
              : ''}
            . Totals update automatically.
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
          onClick={onAddRow}
          disabled={disabled}
        >
          <Plus size={16} />
          <span>Add Transaction</span>
        </button>
      </div>

      <div className="scbc-panel-body">
        {formError && (
          <div className="scbc-alert-danger p-3 mb-3 small" role="alert">
            {formError}
          </div>
        )}

        {duplicateIndices.length > 0 && (
          <div className="scbc-alert-warning p-3 mb-3 small d-flex align-items-start gap-2" role="status">
            <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
            <div>
              Potential duplicate transaction(s) detected on row(s){' '}
              <strong>{duplicateIndices.map((i) => i + 1).join(', ')}</strong> (matching date, type,
              category, reference, and amount). Verify before submitting.
            </div>
          </div>
        )}

        {transactions.length === 0 ? (
          <div className="text-center py-5 px-3 scbc-panel-secondary">
            <p className="text-secondary small mb-3">
              No daily transactions added yet. Add your first Income, Expense, Bank Deposit, or Bank
              Withdrawal entry to begin the ledger.
            </p>
            <button
              type="button"
              className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
              onClick={onAddRow}
              disabled={disabled}
            >
              <Plus size={16} />
              <span>Add First Transaction</span>
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table scbc-ledger-table">
              <thead>
                <tr>
                  <th style={{ width: 44 }}>#</th>
                  <th style={{ minWidth: 150 }}>Date *</th>
                  <th style={{ minWidth: 160 }}>Type *</th>
                  <th style={{ minWidth: 140 }}>Category *</th>
                  <th style={{ minWidth: 150 }}>Ref / Voucher No</th>
                  <th style={{ minWidth: 210 }}>Description *</th>
                  <th style={{ minWidth: 145 }}>Amount (LKR) *</th>
                  <th style={{ minWidth: 145 }}>Payment Method *</th>
                  <th className="text-end" style={{ width: 64 }}>Remove</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((row, index) => {
                  const err = rowErrors[row.id] || rowErrors[index] || {};
                  const isDup = duplicateSet.has(index);

                  return (
                    <tr
                      key={row.id || index}
                      style={
                        isDup
                          ? { backgroundColor: 'rgba(234, 179, 8, 0.05)' }
                          : undefined
                      }
                    >
                      <td className="text-secondary fw-semibold small">{index + 1}</td>

                      <td>
                        <input
                          type="date"
                          aria-label={`Row ${index + 1} transaction date`}
                          min={monitoringStartDate || undefined}
                          max={monitoringEndDate || undefined}
                          className={`form-control ${err.transactionDate ? 'is-invalid' : ''}`}
                          value={row.transactionDate}
                          onChange={(e) =>
                            onUpdateRow(row.id, 'transactionDate', e.target.value)
                          }
                          disabled={disabled}
                        />
                        {err.transactionDate && (
                          <div className="invalid-feedback d-block">{err.transactionDate}</div>
                        )}
                      </td>

                      <td>
                        <select
                          aria-label={`Row ${index + 1} transaction type`}
                          className={`form-select ${err.type ? 'is-invalid' : ''}`}
                          value={row.type}
                          onChange={(e) => onUpdateRow(row.id, 'type', e.target.value)}
                          disabled={disabled}
                        >
                          {TRANSACTION_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        {err.type && (
                          <div className="invalid-feedback d-block">{err.type}</div>
                        )}
                      </td>

                      <td>
                        <select
                          aria-label={`Row ${index + 1} category`}
                          className={`form-select ${err.category ? 'is-invalid' : ''}`}
                          value={row.category}
                          onChange={(e) => onUpdateRow(row.id, 'category', e.target.value)}
                          disabled={disabled}
                        >
                          {TRANSACTION_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        {err.category && (
                          <div className="invalid-feedback d-block">{err.category}</div>
                        )}
                      </td>

                      <td>
                        <input
                          type="text"
                          aria-label={`Row ${index + 1} reference or voucher number`}
                          className="form-control"
                          placeholder="e.g. PV-001"
                          value={row.referenceNumber}
                          onChange={(e) =>
                            onUpdateRow(row.id, 'referenceNumber', e.target.value)
                          }
                          disabled={disabled}
                        />
                      </td>

                      <td>
                        <input
                          type="text"
                          aria-label={`Row ${index + 1} description`}
                          className={`form-control ${err.description ? 'is-invalid' : ''}`}
                          placeholder="Transaction details"
                          value={row.description}
                          onChange={(e) => onUpdateRow(row.id, 'description', e.target.value)}
                          disabled={disabled}
                        />
                        {err.description && (
                          <div className="invalid-feedback d-block">{err.description}</div>
                        )}
                      </td>

                      <td>
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label={`Row ${index + 1} amount in LKR`}
                          className={`form-control text-end ${err.amountInput ? 'is-invalid' : ''}`}
                          placeholder="0.00"
                          value={row.amountInput}
                          onChange={(e) => onUpdateRow(row.id, 'amountInput', e.target.value)}
                          disabled={disabled}
                        />
                        {err.amountInput && (
                          <div className="invalid-feedback d-block">{err.amountInput}</div>
                        )}
                      </td>

                      <td>
                        <select
                          aria-label={`Row ${index + 1} payment method`}
                          className={`form-select ${err.paymentMethod ? 'is-invalid' : ''}`}
                          value={row.paymentMethod}
                          onChange={(e) =>
                            onUpdateRow(row.id, 'paymentMethod', e.target.value)
                          }
                          disabled={disabled}
                        >
                          {PAYMENT_METHODS.map((pm) => (
                            <option key={pm} value={pm}>
                              {pm}
                            </option>
                          ))}
                        </select>
                        {err.paymentMethod && (
                          <div className="invalid-feedback d-block">{err.paymentMethod}</div>
                        )}
                      </td>

                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => onRemoveRow(row.id)}
                          disabled={disabled}
                          title={`Remove row ${index + 1}`}
                          aria-label={`Remove transaction row ${index + 1}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="row g-3 mt-3 pt-3 border-top border-secondary border-opacity-25">
          <div className="col-12 col-sm-4">
            <div className="small text-secondary">Live Total Income</div>
            <div className="fw-bold scbc-amount-cell" style={{ color: '#10B981' }}>
              {formatLkr(summary.totalIncomeMinor)}
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="small text-secondary">Live Total Expenses</div>
            <div className="fw-bold scbc-amount-cell" style={{ color: '#EF4444' }}>
              {formatLkr(summary.totalExpensesMinor)}
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="small text-secondary">Live Net Cash Flow</div>
            <div
              className="fw-bold scbc-amount-cell"
              style={{ color: summary.netCashFlowMinor < 0 ? '#EF4444' : '#22D3EE' }}
            >
              {formatLkr(summary.netCashFlowMinor)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
