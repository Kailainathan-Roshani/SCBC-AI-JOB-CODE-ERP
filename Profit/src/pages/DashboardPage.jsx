import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calculator,
  Database,
  FileSpreadsheet,
  Landmark,
  PieChart as PieChartIcon,
  PlusCircle,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FINANCIAL_PERIODS } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { isFirebaseConfigured } from '../firebase/config';
import { COLLECTIONS, getAllRecords } from '../services/firestoreService';
import '../styles/dashboard.css';
import { buildMonthlySeries, buildRecentTransactions } from '../utils/dashboardMetrics';
import { formatCurrency, formatDate, getPeriodRange } from '../utils/formatters';
import { calculatePnL } from '../utils/pnlCalculator';

const CATEGORY_COLORS = [
  '#EAB308',
  '#10B981',
  '#22D3EE',
  '#3B82F6',
  '#F59E0B',
  '#34D399',
  '#A78BFA',
  '#F87171',
];

function DashboardTooltip({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="dashboard-tooltip">
      {label && <div className="dashboard-tooltip-title">{label}</div>}
      {payload.map((entry) => (
        <div key={entry.dataKey || entry.name} className="dashboard-tooltip-row">
          <span style={{ color: entry.color || 'var(--muted)' }}>{entry.name}:</span>
          <strong className="mono">{formatCurrency(entry.value, currency)}</strong>
        </div>
      ))}
    </div>
  );
}

function getTypeBadgeClass(type) {
  switch (type) {
    case 'Income':
      return 'ok';
    case 'Sale':
      return 'cyan';
    case 'Purchase':
      return 'gold';
    case 'Expense':
    default:
      return 'bad';
  }
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Paid':
    case 'Recorded':
      return 'ok';
    case 'Pending':
      return 'gold';
    case 'Partial':
      return 'cyan';
    case 'Overdue':
    case 'Cancelled':
      return 'bad';
    default:
      return 'muted';
  }
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { settings, globalSearch } = useSettings();
  const currency = settings.currency || 'USD';

  const [period, setPeriod] = useState('all_time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedRange, setAppliedRange] = useState({ startDate: '', endDate: '' });

  const [ledger, setLedger] = useState({
    incomes: [],
    expenses: [],
    sales: [],
    purchases: [],
  });
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  const fetchAllLedgerData = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setLedger({ incomes: [], expenses: [], sales: [], purchases: [] });
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const [incomes, expenses, sales, purchases] = await Promise.all([
        getAllRecords(COLLECTIONS.INCOMES),
        getAllRecords(COLLECTIONS.EXPENSES),
        getAllRecords(COLLECTIONS.SALES),
        getAllRecords(COLLECTIONS.PURCHASES),
      ]);
      setLedger({ incomes, expenses, sales, purchases });
    } catch (err) {
      setError(err?.message || 'Unable to fetch financial records from Cloud Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!isFirebaseConfigured) return;
      try {
        const [incomes, expenses, sales, purchases] = await Promise.all([
          getAllRecords(COLLECTIONS.INCOMES),
          getAllRecords(COLLECTIONS.EXPENSES),
          getAllRecords(COLLECTIONS.SALES),
          getAllRecords(COLLECTIONS.PURCHASES),
        ]);
        if (active) {
          setLedger({ incomes, expenses, sales, purchases });
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Unable to fetch financial records from Cloud Firestore.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handlePeriodChange = (e) => {
    const nextPeriod = e.target.value;
    setPeriod(nextPeriod);
    if (nextPeriod === 'custom') return;
    const range = getPeriodRange(nextPeriod, settings.fiscalStartMonth);
    if (range) {
      setStartDate(range.startDate);
      setEndDate(range.endDate);
      setAppliedRange({ startDate: range.startDate, endDate: range.endDate });
    }
  };

  const handleApplyFilter = (e) => {
    e.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setError('Start Date cannot be later than End Date.');
      return;
    }
    setError('');
    setAppliedRange({ startDate, endDate });
  };

  const handleResetFilters = () => {
    setPeriod('all_time');
    setStartDate('');
    setEndDate('');
    setError('');
    setAppliedRange({ startDate: '', endDate: '' });
  };

  const pnl = useMemo(
    () =>
      calculatePnL({
        ...ledger,
        startDate: appliedRange.startDate,
        endDate: appliedRange.endDate,
      }),
    [ledger, appliedRange]
  );

  const monthlySeries = useMemo(
    () =>
      buildMonthlySeries({
        ...ledger,
        startDate: appliedRange.startDate,
        endDate: appliedRange.endDate,
      }),
    [ledger, appliedRange]
  );

  const recentTransactions = useMemo(
    () =>
      buildRecentTransactions({
        ...ledger,
        startDate: appliedRange.startDate,
        endDate: appliedRange.endDate,
        search: globalSearch,
        limit: 10,
      }),
    [ledger, appliedRange, globalSearch]
  );

  const totalRecordCount =
    pnl.counts.incomes + pnl.counts.expenses + pnl.counts.sales + pnl.counts.purchases;
  const isNetLoss = pnl.netLoss > 0;
  const netDisplayValue = isNetLoss ? -pnl.netLoss : pnl.netProfit;
  const marginRatio = Math.max(0, Math.min(100, Math.abs(pnl.netMarginPct || 0)));

  return (
    <div className="dashboard-page reveal">
      {/* Period Filter & Header Bar */}
      <div className="glass dashboard-hero-bar">
        <div>
          <h2 className="dashboard-hero-title">Executive Financial Overview</h2>
          <p className="dashboard-hero-subtitle">
            Live Cloud Firestore telemetry across Income, Sales, Purchases (COGS), and Expenses.
          </p>
        </div>

        <form className="dashboard-filter-form" onSubmit={handleApplyFilter}>
          <div className="dashboard-filter-item">
            <label htmlFor="dash-period">Financial Period</label>
            <select id="dash-period" value={period} onChange={handlePeriodChange}>
              {FINANCIAL_PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="dashboard-filter-item">
            <label htmlFor="dash-start">Start Date</label>
            <input
              id="dash-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setPeriod('custom');
                setStartDate(e.target.value);
              }}
            />
          </div>

          <div className="dashboard-filter-item">
            <label htmlFor="dash-end">End Date</label>
            <input
              id="dash-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setPeriod('custom');
                setEndDate(e.target.value);
              }}
            />
          </div>

          <button type="submit" className="btn btn-gold btn-sm">
            Apply Filter
          </button>

          <button type="button" className="btn btn-sm" onClick={handleResetFilters}>
            <RotateCcw size={14} />
            Reset
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={fetchAllLedgerData}
            disabled={loading}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </form>
      </div>

      {/* Quick Action Buttons */}
      <div className="glass dashboard-actions-strip">
        <span className="dashboard-actions-label">Quick Actions</span>
        <div className="row">
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => navigate('/income')}
          >
            <PlusCircle size={15} />
            Add Income
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => navigate('/expenses')}
          >
            <Receipt size={15} />
            Add Expense
          </button>
          <button
            type="button"
            className="btn btn-green btn-sm"
            onClick={() => navigate('/sales')}
          >
            <ShoppingBag size={15} />
            Record Sale
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => navigate('/purchases')}
          >
            <Landmark size={15} />
            Record Purchase
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => navigate('/profit-loss')}
          >
            <Calculator size={15} />
            P&amp;L Statement
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => navigate('/reports')}
          >
            <FileSpreadsheet size={15} />
            Reports
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="notice row between" role="alert">
          <div className="row">
            <AlertTriangle size={18} color="#F87171" />
            <span>
              <strong>Firestore Error:</strong> {error}
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={fetchAllLedgerData}>
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="glass dashboard-state-panel">
          <div className="dashboard-spinner" />
          <h3>Syncing Financial Ledger</h3>
          <p>Loading live Cloud Firestore income, expense, sales, and purchase records...</p>
        </div>
      ) : (
        <>
          {/* 1. Six Financial Summary Cards */}
          <div className="grid g3">
            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">Total Revenue</span>
                <div className="card-icon">
                  <TrendingUp size={19} />
                </div>
              </div>
              <div className="stat dashboard-stat-value is-gold">
                {formatCurrency(pnl.totalRevenue, currency)}
                <small>Sales + Other Operating Income</small>
              </div>
              <div className="dashboard-card-foot">
                <span>Gross Margin</span>
                <span className="badge gold">{pnl.grossMarginPct}%</span>
              </div>
            </div>

            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">Total Sales</span>
                <div className="card-icon">
                  <ShoppingBag size={19} />
                </div>
              </div>
              <div className="stat dashboard-stat-value is-cyan">
                {formatCurrency(pnl.totalSales, currency)}
                <small>{pnl.counts.sales} active sales invoice(s)</small>
              </div>
              <div className="dashboard-card-foot">
                <span>Source</span>
                <span className="badge cyan">Sales Ledger</span>
              </div>
            </div>

            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">Total Other Income</span>
                <div className="card-icon">
                  <Wallet size={19} />
                </div>
              </div>
              <div className="stat dashboard-stat-value is-emerald">
                {formatCurrency(pnl.totalIncome, currency)}
                <small>{pnl.counts.incomes} income record(s)</small>
              </div>
              <div className="dashboard-card-foot">
                <span>Categories</span>
                <span className="badge ok">{pnl.incomeByCategory.length} active</span>
              </div>
            </div>

            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">Cost of Goods Sold</span>
                <div className="card-icon">
                  <Landmark size={19} />
                </div>
              </div>
              <div className="stat dashboard-stat-value is-bad">
                {formatCurrency(pnl.costOfGoodsSold, currency)}
                <small>{pnl.counts.purchases} active purchase order(s)</small>
              </div>
              <div className="dashboard-card-foot">
                <span>Gross Profit</span>
                <span className="badge gold">{formatCurrency(pnl.grossProfit, currency)}</span>
              </div>
            </div>

            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">Total Expenses</span>
                <div className="card-icon">
                  <TrendingDown size={19} />
                </div>
              </div>
              <div className="stat dashboard-stat-value is-bad">
                {formatCurrency(pnl.totalExpenses, currency)}
                <small>{pnl.counts.expenses} operating expense(s)</small>
              </div>
              <div className="dashboard-card-foot">
                <span>Categories</span>
                <span className="badge bad">{pnl.expenseByCategory.length} active</span>
              </div>
            </div>

            <div className="glass dashboard-summary-card reveal">
              <div className="row between">
                <span className="dashboard-card-label">
                  {isNetLoss ? 'Net Loss' : 'Net Profit'}
                </span>
                <div className="card-icon">
                  <Activity size={19} />
                </div>
              </div>
              <div
                className={`stat dashboard-stat-value ${isNetLoss ? 'is-bad' : 'is-emerald'}`}
              >
                {formatCurrency(netDisplayValue, currency)}
                <small>
                  {isNetLoss ? 'Operating Deficit' : `Net Margin: ${pnl.netMarginPct}%`}
                </small>
              </div>
              <div>
                <div className="dashboard-card-foot" style={{ marginBottom: '0.4rem' }}>
                  <span>Performance Status</span>
                  <span className={`badge ${isNetLoss ? 'bad' : 'ok'}`}>
                    {isNetLoss ? 'Net Loss' : 'Profitable'}
                  </span>
                </div>
                <div className="progress" aria-label="Net Margin Progress">
                  <div style={{ width: `${marginRatio}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Empty State if zero database records exist across all 4 collections */}
          {totalRecordCount === 0 && !error ? (
            <div className="glass dashboard-state-panel">
              <div className="card-icon">
                <Database size={20} />
              </div>
              <h3>No Database Records in Selected Period</h3>
              <p>
                Add transactions in Income Management, Expense Management, Sales Management, or
                Purchase Management to populate the live charts and ledger summary.
              </p>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => navigate('/income')}
                >
                  <PlusCircle size={15} />
                  Create First Income Entry
                </button>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={() => navigate('/sales')}
                >
                  <ShoppingBag size={15} />
                  Record First Sale
                </button>
              </div>
            </div>
          ) : null}

          {/* 2 & 3. Monthly Income vs Expense Chart + Profit & Loss Chart */}
          <div className="grid g2">
            <div className="glass dashboard-chart-card">
              <div className="dashboard-chart-header">
                <div>
                  <h3>Monthly Income vs Expense</h3>
                  <p>Total inflow (Sales + Income) compared with outflow (Expenses + COGS)</p>
                </div>
                <span className="badge cyan">{monthlySeries.length} month(s)</span>
              </div>

              {monthlySeries.length === 0 ? (
                <div className="dashboard-chart-empty">
                  <BarChartIconPlaceholder />
                  <span>No monthly activity recorded for the selected date range.</span>
                </div>
              ) : (
                <div className="dashboard-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlySeries}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} />
                      <Tooltip content={<DashboardTooltip currency={currency} />} />
                      <Legend wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
                      <Bar
                        dataKey="income"
                        name="Total Inflow"
                        fill="#10B981"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="expense"
                        name="Total Outflow"
                        fill="#F87171"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="glass dashboard-chart-card">
              <div className="dashboard-chart-header">
                <div>
                  <h3>Profit &amp; Loss Trend</h3>
                  <p>Monthly net surplus or deficit computed without double-counting</p>
                </div>
                <span className={`badge ${isNetLoss ? 'bad' : 'ok'}`}>
                  {formatCurrency(netDisplayValue, currency)}
                </span>
              </div>

              {monthlySeries.length === 0 ? (
                <div className="dashboard-chart-empty">
                  <TrendingUp size={24} color="var(--gold)" />
                  <span>No Profit &amp; Loss trend data available for this period.</span>
                </div>
              ) : (
                <div className="dashboard-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={monthlySeries}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dashNetFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#EAB308" stopOpacity={0.42} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} />
                      <Tooltip content={<DashboardTooltip currency={currency} />} />
                      <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeDasharray="4 4" />
                      <Area
                        type="monotone"
                        dataKey="net"
                        name="Net Profit / Loss"
                        stroke="#EAB308"
                        strokeWidth={2.5}
                        fill="url(#dashNetFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* 4 & 5. Income Category Chart + Expense Category Chart */}
          <div className="grid g2">
            <div className="glass dashboard-chart-card">
              <div className="dashboard-chart-header">
                <div>
                  <h3>Income Category Distribution</h3>
                  <p>Non-sale operating income grouped by category</p>
                </div>
                <span className="badge ok">{formatCurrency(pnl.totalIncome, currency)}</span>
              </div>

              {pnl.incomeByCategory.length === 0 ? (
                <div className="dashboard-chart-empty">
                  <PieChartIcon size={24} color="var(--emerald)" />
                  <span>No income entries recorded for this period.</span>
                </div>
              ) : (
                <>
                  <div className="dashboard-chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pnl.incomeByCategory}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={95}
                          paddingAngle={3}
                        >
                          {pnl.incomeByCategory.map((item, idx) => (
                            <Cell
                              key={item.category}
                              fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<DashboardTooltip currency={currency} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="dashboard-category-legend">
                    {pnl.incomeByCategory.map((item, idx) => (
                      <div key={item.category} className="dashboard-legend-item">
                        <div className="dashboard-legend-label">
                          <span
                            className="dashboard-legend-dot"
                            style={{
                              backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                            }}
                          />
                          <span title={item.category}>{item.category}</span>
                        </div>
                        <strong className="mono">{formatCurrency(item.total, currency)}</strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="glass dashboard-chart-card">
              <div className="dashboard-chart-header">
                <div>
                  <h3>Expense Category Distribution</h3>
                  <p>Operating expenses grouped by category</p>
                </div>
                <span className="badge bad">{formatCurrency(pnl.totalExpenses, currency)}</span>
              </div>

              {pnl.expenseByCategory.length === 0 ? (
                <div className="dashboard-chart-empty">
                  <PieChartIcon size={24} color="var(--bad)" />
                  <span>No operating expenses recorded for this period.</span>
                </div>
              ) : (
                <>
                  <div className="dashboard-chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pnl.expenseByCategory}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={95}
                          paddingAngle={3}
                        >
                          {pnl.expenseByCategory.map((item, idx) => (
                            <Cell
                              key={item.category}
                              fill={CATEGORY_COLORS[(idx + 2) % CATEGORY_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<DashboardTooltip currency={currency} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="dashboard-category-legend">
                    {pnl.expenseByCategory.map((item, idx) => (
                      <div key={item.category} className="dashboard-legend-item">
                        <div className="dashboard-legend-label">
                          <span
                            className="dashboard-legend-dot"
                            style={{
                              backgroundColor: CATEGORY_COLORS[(idx + 2) % CATEGORY_COLORS.length],
                            }}
                          />
                          <span title={item.category}>{item.category}</span>
                        </div>
                        <strong className="mono">{formatCurrency(item.total, currency)}</strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 6. Recent Transactions Table */}
          <div className="glass">
            <div className="row between" style={{ marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0 }}>Recent Transactions</h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem' }}>
                  Latest 10 entries across Income, Expenses, Sales, and Purchases
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm right"
                onClick={() => navigate('/reports')}
              >
                Full Reports
                <ArrowRight size={14} />
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="dashboard-chart-empty" style={{ height: '180px' }}>
                <Database size={22} color="var(--gold)" />
                <span>No matching transactions found for the current filters.</span>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Type</th>
                      <th>Title / Party</th>
                      <th>Category / Ref</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTransactions.map((tx) => (
                      <tr key={tx.uid}>
                        <td className="mono" style={{ color: 'var(--cyan)', fontSize: '0.82rem' }}>
                          {tx.recordId}
                        </td>
                        <td>
                          <span className={`badge ${getTypeBadgeClass(tx.type)}`}>{tx.type}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{tx.title}</td>
                        <td className="muted">{tx.category}</td>
                        <td className="muted">{tx.method}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(tx.status)}`}>
                            {tx.status}
                          </span>
                        </td>
                        <td>{formatDate(tx.date)}</td>
                        <td
                          style={{ textAlign: 'right' }}
                          className={
                            tx.isInflow ? 'dashboard-tx-amount-in' : 'dashboard-tx-amount-out'
                          }
                        >
                          {tx.isInflow ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function BarChartIconPlaceholder() {
  return <Activity size={24} color="var(--cyan)" />;
}
