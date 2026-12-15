import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Database,
  Download,
  Printer,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import FormField from '../components/common/FormField';
import { FINANCIAL_PERIODS } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { isFirebaseConfigured } from '../firebase/config';
import { COLLECTIONS, getAllRecords } from '../services/firestoreService';
import { showError, showSuccess } from '../utils/alerts';
import { exportPnLPDF } from '../utils/exportUtils';
import { formatCurrency, getPeriodRange } from '../utils/formatters';
import { calculatePnL } from '../utils/pnlCalculator';
import { validateOptionalDate, validateSelection } from '../utils/validators';

export default function ProfitLossPage() {
  const { settings, pushNotification } = useSettings();

  const initialPeriodRange = getPeriodRange('all_time', settings.fiscalStartMonth);
  const [financialPeriod, setFinancialPeriod] = useState('all_time');
  const [startDate, setStartDate] = useState(initialPeriodRange?.startDate || '');
  const [endDate, setEndDate] = useState(initialPeriodRange?.endDate || '');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const submitLock = useRef(false);

  const [ledgerData, setLedgerData] = useState({
    incomes: [],
    expenses: [],
    sales: [],
    purchases: [],
  });

  const [pnl, setPnl] = useState(() =>
    calculatePnL({
      incomes: [],
      expenses: [],
      sales: [],
      purchases: [],
      startDate: '',
      endDate: '',
    })
  );

  const fetchAndCalculate = useCallback(
    async (sDate, eDate, notifyUser = false) => {
      if (!isFirebaseConfigured) {
        const emptyResult = calculatePnL({
          incomes: [],
          expenses: [],
          sales: [],
          purchases: [],
          startDate: sDate,
          endDate: eDate,
        });
        setPnl(emptyResult);
        return;
      }

      if (sDate && eDate && sDate > eDate) {
        showError('Invalid Date Range', 'Start Date cannot be later than End Date.');
        return;
      }

      setLoading(true);
      try {
        const [incomes, expenses, sales, purchases] = await Promise.all([
          getAllRecords(COLLECTIONS.INCOMES),
          getAllRecords(COLLECTIONS.EXPENSES),
          getAllRecords(COLLECTIONS.SALES),
          getAllRecords(COLLECTIONS.PURCHASES),
        ]);
        setLedgerData({ incomes, expenses, sales, purchases });
        const computed = calculatePnL({
          incomes,
          expenses,
          sales,
          purchases,
          startDate: sDate,
          endDate: eDate,
        });
        setPnl(computed);
        if (notifyUser) {
          pushNotification(
            'P&L Statement Calculated',
            `Revenue ${formatCurrency(computed.totalRevenue, settings.currency)} • Net ${
              computed.netLoss > 0
                ? `Loss ${formatCurrency(computed.netLoss, settings.currency)}`
                : `Profit ${formatCurrency(computed.netProfit, settings.currency)}`
            }`
          );
          showSuccess(
            'Statement Calculated',
            'Profit & Loss metrics updated from live Cloud Firestore records.'
          );
        }
      } catch (err) {
        showError('Calculation Error', err.message);
      } finally {
        setLoading(false);
      }
    },
    [pushNotification, settings.currency]
  );

  useEffect(() => {
    fetchAndCalculate('', '', false);
  }, [fetchAndCalculate]);

  const handlePeriodChange = (e) => {
    const period = e.target.value;
    setFinancialPeriod(period);
    if (period !== 'custom') {
      const range = getPeriodRange(period, settings.fiscalStartMonth);
      if (range) {
        setStartDate(range.startDate);
        setEndDate(range.endDate);
      }
    }
  };

  const handleCalculateSubmit = async (e) => {
    e.preventDefault();
    if (submitLock.current) return;
    const nextErrors = {};
    const periodError = validateSelection(financialPeriod, FINANCIAL_PERIODS, 'Financial Period');
    const startError = validateOptionalDate(startDate, 'Start Date');
    const endError = validateOptionalDate(endDate, 'End Date');
    if (periodError) nextErrors.financialPeriod = periodError;
    if (startError) nextErrors.startDate = startError;
    if (endError) nextErrors.endDate = endError;
    if (startDate && endDate && startDate > endDate) {
      nextErrors.endDate = 'End Date cannot be earlier than Start Date.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    submitLock.current = true;
    try {
      await fetchAndCalculate(startDate, endDate, true);
    } finally {
      submitLock.current = false;
    }
  };

  const handleReset = () => {
    setFinancialPeriod('all_time');
    setStartDate('');
    setEndDate('');
    setErrors({});
    const computed = calculatePnL({
      ...ledgerData,
      startDate: '',
      endDate: '',
    });
    setPnl(computed);
  };

  const periodLabel =
    FINANCIAL_PERIODS.find((p) => p.value === financialPeriod)?.label || 'Custom Range';

  const hasAnyRecords =
    pnl.counts.incomes + pnl.counts.expenses + pnl.counts.sales + pnl.counts.purchases > 0;

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Filter & Controls Card */}
      <section className="glass-card no-print">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <Calculator size={20} />
            </div>
            <div>
              <h2 className="card-title">Profit &amp; Loss Statement Parameters</h2>
              <p className="card-subtitle">
                Computes Revenue (Sales + Other Income), COGS (Purchases), Gross Profit, and Net Profit/Loss without double-counting.
              </p>
            </div>
          </div>
        </div>

        <form className="card-body" onSubmit={handleCalculateSubmit}>
          <div className="form-grid">
            <FormField
              label="Financial Period"
              name="financialPeriod"
              type="select"
              value={financialPeriod}
              onChange={(e) => {
                handlePeriodChange(e);
                setErrors((prev) => ({ ...prev, financialPeriod: '' }));
              }}
              options={FINANCIAL_PERIODS}
              required
              error={errors.financialPeriod}
            />

            <FormField
              label="Start Date"
              name="startDate"
              type="date"
              value={startDate}
              onChange={(e) => {
                setFinancialPeriod('custom');
                setStartDate(e.target.value);
                setErrors((prev) => ({ ...prev, startDate: '', endDate: '' }));
              }}
              error={errors.startDate}
            />

            <FormField
              label="End Date"
              name="endDate"
              type="date"
              value={endDate}
              onChange={(e) => {
                setFinancialPeriod('custom');
                setEndDate(e.target.value);
                setErrors((prev) => ({ ...prev, endDate: '' }));
              }}
              error={errors.endDate}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Calculator size={17} />
              {loading ? 'Calculating...' : 'Calculate'}
            </button>

            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <RotateCcw size={16} />
              Reset
            </button>

            <button
              type="button"
              className="btn btn-cyan"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Print Statement
            </button>

            <button
              type="button"
              className="btn btn-emerald"
              onClick={() =>
                exportPnLPDF(pnl, { startDate, endDate, periodLabel }, settings)
              }
            >
              <Download size={16} />
              Download PDF
            </button>
          </div>
        </form>
      </section>

      {/* 8 Executive Financial Metric Cards */}
      <section className="kpi-grid">
        <div className="kpi-card gold">
          <div className="kpi-top">
            <span>Total Revenue</span>
            <TrendingUp size={16} color="var(--accent-gold-bright)" />
          </div>
          <div className="kpi-value">{formatCurrency(pnl.totalRevenue, settings.currency)}</div>
          <div className="kpi-caption">Total Sales + Total Other Income</div>
        </div>

        <div className="kpi-card cyan">
          <div className="kpi-top">
            <span>Total Sales</span>
          </div>
          <div className="kpi-value">{formatCurrency(pnl.totalSales, settings.currency)}</div>
          <div className="kpi-caption">{pnl.counts.sales} active sales invoice(s)</div>
        </div>

        <div className="kpi-card emerald">
          <div className="kpi-top">
            <span>Total Income</span>
          </div>
          <div className="kpi-value">{formatCurrency(pnl.totalIncome, settings.currency)}</div>
          <div className="kpi-caption">{pnl.counts.incomes} non-sale income entry(ies)</div>
        </div>

        <div className="kpi-card rose">
          <div className="kpi-top">
            <span>Cost of Goods Sold</span>
            <TrendingDown size={16} color="#fda4af" />
          </div>
          <div className="kpi-value">{formatCurrency(pnl.costOfGoodsSold, settings.currency)}</div>
          <div className="kpi-caption">{pnl.counts.purchases} active purchase order(s)</div>
        </div>

        <div className="kpi-card rose">
          <div className="kpi-top">
            <span>Total Expenses</span>
          </div>
          <div className="kpi-value">{formatCurrency(pnl.totalExpenses, settings.currency)}</div>
          <div className="kpi-caption">{pnl.counts.expenses} operating expense entry(ies)</div>
        </div>

        <div className={`kpi-card ${pnl.grossProfit >= 0 ? 'emerald' : 'rose'}`}>
          <div className="kpi-top">
            <span>Gross Profit</span>
          </div>
          <div className="kpi-value">{formatCurrency(pnl.grossProfit, settings.currency)}</div>
          <div className="kpi-caption">Gross Margin: {pnl.grossMarginPct}%</div>
        </div>

        <div className="kpi-card emerald">
          <div className="kpi-top">
            <span>Net Profit</span>
          </div>
          <div className="kpi-value" style={{ color: 'var(--accent-emerald-bright)' }}>
            {formatCurrency(pnl.netProfit, settings.currency)}
          </div>
          <div className="kpi-caption">
            {pnl.netProfit > 0 ? `Net Margin: ${pnl.netMarginPct}%` : 'No net surplus in period'}
          </div>
        </div>

        <div className="kpi-card rose">
          <div className="kpi-top">
            <span>Net Loss</span>
          </div>
          <div className="kpi-value" style={{ color: pnl.netLoss > 0 ? '#fda4af' : 'var(--text-primary)' }}>
            {formatCurrency(pnl.netLoss, settings.currency)}
          </div>
          <div className="kpi-caption">
            {pnl.netLoss > 0 ? 'Operating deficit recorded' : 'Zero net deficit'}
          </div>
        </div>
      </section>

      {/* Formal Accounting Statement Table */}
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h3 className="card-title">
                Income &amp; Profit / Loss Statement — {settings.companyName || 'Aurelia Ledger'}
              </h3>
              <p className="card-subtitle">
                {startDate || endDate
                  ? `Reporting Window: ${startDate || 'Inception'} to ${endDate || 'Present'} (${periodLabel})`
                  : `Reporting Window: ${periodLabel}`}
              </p>
            </div>
          </div>
        </div>

        <div className="card-body">
          {!hasAnyRecords ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Database size={24} />
              </div>
              <h4>No Financial Activity in Selected Period</h4>
              <p>
                Add records in Income Management, Expense Management, Sales Management, or Purchase
                Management to generate a live Profit &amp; Loss statement.
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="corp-table">
                <thead>
                  <tr>
                    <th>Accounting Line Item</th>
                    <th>Source Collection</th>
                    <th style={{ textAlign: 'right' }}>Amount ({settings.currency || 'USD'})</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="statement-section-row">
                    <td colSpan={3}>1. Revenue Stream</td>
                  </tr>
                  <tr>
                    <td className="cell-strong">Sales Revenue (Active Invoices)</td>
                    <td>Sales Management ({pnl.counts.sales} records)</td>
                    <td className="cell-amount positive" style={{ textAlign: 'right' }}>
                      {formatCurrency(pnl.totalSales, settings.currency)}
                    </td>
                  </tr>
                  {pnl.incomeByCategory.map((item) => (
                    <tr key={`inc-${item.category}`}>
                      <td style={{ paddingLeft: '28px' }}>Other Income — {item.category}</td>
                      <td>Income Management</td>
                      <td className="cell-amount positive" style={{ textAlign: 'right' }}>
                        {formatCurrency(item.total, settings.currency)}
                      </td>
                    </tr>
                  ))}
                  {pnl.incomeByCategory.length === 0 && (
                    <tr>
                      <td style={{ paddingLeft: '28px' }}>Other Operating Income</td>
                      <td>Income Management (0 records)</td>
                      <td className="cell-amount" style={{ textAlign: 'right' }}>
                        {formatCurrency(0, settings.currency)}
                      </td>
                    </tr>
                  )}
                  <tr className="statement-total-row">
                    <td>Total Revenue (Sales + Other Income)</td>
                    <td>Consolidated Revenue</td>
                    <td className="cell-amount" style={{ textAlign: 'right' }}>
                      {formatCurrency(pnl.totalRevenue, settings.currency)}
                    </td>
                  </tr>

                  <tr className="statement-section-row">
                    <td colSpan={3}>2. Cost of Goods Sold &amp; Gross Profit</td>
                  </tr>
                  <tr>
                    <td className="cell-strong">Less: Cost of Goods Sold (Purchases)</td>
                    <td>Purchase Management ({pnl.counts.purchases} records)</td>
                    <td className="cell-amount negative" style={{ textAlign: 'right' }}>
                      ({formatCurrency(pnl.costOfGoodsSold, settings.currency)})
                    </td>
                  </tr>
                  <tr className="statement-total-row">
                    <td>Gross Profit (Margin: {pnl.grossMarginPct}%)</td>
                    <td>Total Revenue − COGS</td>
                    <td className="cell-amount" style={{ textAlign: 'right' }}>
                      {formatCurrency(pnl.grossProfit, settings.currency)}
                    </td>
                  </tr>

                  <tr className="statement-section-row">
                    <td colSpan={3}>3. Operating Expenses</td>
                  </tr>
                  {pnl.expenseByCategory.map((item) => (
                    <tr key={`exp-${item.category}`}>
                      <td style={{ paddingLeft: '28px' }}>{item.category}</td>
                      <td>Expense Management</td>
                      <td className="cell-amount negative" style={{ textAlign: 'right' }}>
                        ({formatCurrency(item.total, settings.currency)})
                      </td>
                    </tr>
                  ))}
                  {pnl.expenseByCategory.length === 0 && (
                    <tr>
                      <td style={{ paddingLeft: '28px' }}>Operating Expenses</td>
                      <td>Expense Management (0 records)</td>
                      <td className="cell-amount" style={{ textAlign: 'right' }}>
                        {formatCurrency(0, settings.currency)}
                      </td>
                    </tr>
                  )}
                  <tr className="statement-total-row">
                    <td>Total Operating Expenses</td>
                    <td>Consolidated Expenses</td>
                    <td className="cell-amount negative" style={{ textAlign: 'right' }}>
                      ({formatCurrency(pnl.totalExpenses, settings.currency)})
                    </td>
                  </tr>

                  <tr className="statement-section-row">
                    <td colSpan={3}>4. Final Financial Outcome</td>
                  </tr>
                  <tr className="statement-total-row">
                    <td>
                      {pnl.netLoss > 0
                        ? 'NET LOSS'
                        : `NET PROFIT (Net Margin: ${pnl.netMarginPct}%)`}
                    </td>
                    <td>Gross Profit − Operating Expenses</td>
                    <td
                      className={`cell-amount ${pnl.netLoss > 0 ? 'negative' : 'positive'}`}
                      style={{ textAlign: 'right', fontSize: '1.05rem' }}
                    >
                      {pnl.netLoss > 0
                        ? `-${formatCurrency(pnl.netLoss, settings.currency)}`
                        : formatCurrency(pnl.netProfit, settings.currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
