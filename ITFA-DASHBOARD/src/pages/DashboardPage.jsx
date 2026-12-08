import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useITFA } from '../context/ITFAContext';
import {
  FILING_STATUSES,
  INCOME_TYPES,
  DEFAULT_ASSESSMENT_YEARS,
} from '../utils/constants';
import { formatDateTime, formatLKR, toNumber } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const CHART_TEXT = '#94A3B8';
const CHART_GRID = 'rgba(148, 163, 184, 0.12)';

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    filings,
    clients,
    staffList,
    settings,
    taxRulesByYear,
    selectedAssessmentYear,
    loadingGlobal,
    refreshAll,
  } = useITFA();

  const [statusFilter, setStatusFilter] = useState('ALL');

  const years = settings?.assessmentYears?.length
    ? settings.assessmentYears
    : DEFAULT_ASSESSMENT_YEARS;

  const filteredFilings = useMemo(() => {
    return filings.filter((f) => {
      if (selectedAssessmentYear !== 'ALL' && f.assessmentYear !== selectedAssessmentYear) {
        return false;
      }
      if (statusFilter !== 'ALL' && f.filingStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [filings, selectedAssessmentYear, statusFilter]);

  const stats = useMemo(() => {
    const totalCases = filteredFilings.length;
    const pendingFilings = filteredFilings.filter(
      (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
    ).length;
    const filedReturns = filteredFilings.filter(
      (f) => f.filingStatus === 'Filed' || f.filingStatus === 'Paid'
    ).length;

    let totalPayable = 0;
    let totalRefund = 0;
    for (const f of filteredFilings) {
      if (f.calculation?.rulesVerified) {
        totalPayable += toNumber(f.calculation?.balanceTaxPayable);
        totalRefund += toNumber(f.calculation?.refundAmount);
      }
    }

    return {
      totalCases,
      pendingFilings,
      filedReturns,
      totalPayable,
      totalRefund,
    };
  }, [filteredFilings]);

  // 1. Assessment-year-wise filing summary (uses all filings matching status filter)
  const yearSummaryData = useMemo(() => {
    const yearBase = filings.filter(
      (f) => statusFilter === 'ALL' || f.filingStatus === statusFilter
    );
    const counts = years.map(
      (yr) => yearBase.filter((f) => f.assessmentYear === yr).length
    );
    return {
      labels: years,
      datasets: [
        {
          label: 'ITFA Filings',
          data: counts,
          backgroundColor: 'rgba(234, 179, 8, 0.72)',
          borderColor: '#EAB308',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [filings, years, statusFilter]);

  // 2. Filing status distribution
  const statusChartData = useMemo(() => {
    const counts = FILING_STATUSES.map(
      (st) => filteredFilings.filter((f) => f.filingStatus === st).length
    );
    return {
      labels: FILING_STATUSES,
      datasets: [
        {
          data: counts,
          backgroundColor: [
            'rgba(148, 163, 184, 0.65)',
            'rgba(251, 191, 36, 0.75)',
            'rgba(34, 211, 238, 0.75)',
            'rgba(16, 185, 129, 0.8)',
          ],
          borderColor: ['#94A3B8', '#FBBF24', '#22D3EE', '#10B981'],
          borderWidth: 1,
        },
      ],
    };
  }, [filteredFilings]);

  // 3. Income category distribution
  const incomeCategoryData = useMemo(() => {
    const counts = INCOME_TYPES.map(
      (t) => filteredFilings.filter((f) => f.incomeType === t).length
    );
    return {
      labels: INCOME_TYPES,
      datasets: [
        {
          label: 'Cases',
          data: counts,
          backgroundColor: 'rgba(34, 211, 238, 0.68)',
          borderColor: '#22D3EE',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [filteredFilings]);

  // 4. Tax payable vs refund by year
  const payableVsRefundData = useMemo(() => {
    const targetYears =
      selectedAssessmentYear === 'ALL' ? years : [selectedAssessmentYear];
    const payableSeries = targetYears.map((yr) =>
      filings
        .filter(
          (f) =>
            f.assessmentYear === yr &&
            (statusFilter === 'ALL' || f.filingStatus === statusFilter) &&
            f.calculation?.rulesVerified
        )
        .reduce((acc, f) => acc + toNumber(f.calculation?.balanceTaxPayable), 0)
    );
    const refundSeries = targetYears.map((yr) =>
      filings
        .filter(
          (f) =>
            f.assessmentYear === yr &&
            (statusFilter === 'ALL' || f.filingStatus === statusFilter) &&
            f.calculation?.rulesVerified
        )
        .reduce((acc, f) => acc + toNumber(f.calculation?.refundAmount), 0)
    );

    return {
      labels: targetYears,
      datasets: [
        {
          label: 'Tax Payable (LKR)',
          data: payableSeries,
          backgroundColor: 'rgba(234, 179, 8, 0.75)',
          borderColor: '#EAB308',
          borderWidth: 1,
          borderRadius: 6,
        },
        {
          label: 'Refund (LKR)',
          data: refundSeries,
          backgroundColor: 'rgba(16, 185, 129, 0.75)',
          borderColor: '#10B981',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [filings, years, selectedAssessmentYear, statusFilter]);

  // 5. Staff-wise filing activity
  const staffActivityData = useMemo(() => {
    const map = new Map();
    for (const s of staffList) {
      map.set(s.fullName, 0);
    }
    for (const f of filteredFilings) {
      const name = f.assignedStaffName || f.updatedByStaffName || 'Unassigned';
      map.set(name, (map.get(name) || 0) + 1);
    }
    const entries = Array.from(map.entries()).filter(([, count]) => count > 0 || staffList.length <= 8);
    return {
      labels: entries.map(([name]) => name),
      datasets: [
        {
          label: 'Handled Filings',
          data: entries.map(([, count]) => count),
          backgroundColor: 'rgba(16, 185, 129, 0.7)',
          borderColor: '#10B981',
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    };
  }, [filteredFilings, staffList]);

  const commonBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: CHART_TEXT } },
    },
    scales: {
      x: { ticks: { color: CHART_TEXT }, grid: { color: CHART_GRID } },
      y: {
        beginAtZero: true,
        ticks: { color: CHART_TEXT, precision: 0 },
        grid: { color: CHART_GRID },
      },
    },
  };

  const activeYearRule =
    selectedAssessmentYear !== 'ALL' ? taxRulesByYear[selectedAssessmentYear] : null;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">INCOME TAX DIVISION • OVERVIEW</div>
          <h1 className="mb-1">ITFA Staff Dashboard</h1>
          <p className="mb-0">
            Individual Income Tax Filing Annual — live Firestore analytics for{' '}
            <strong className="text-warning">
              {selectedAssessmentYear === 'ALL'
                ? 'All Assessment Years'
                : `Assessment Year ${selectedAssessmentYear}`}
            </strong>
          </p>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', minWidth: 170 }}
            aria-label="Filter dashboard by filing status"
          >
            <option value="ALL">All Statuses</option>
            {FILING_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-itfa"
            onClick={refreshAll}
            disabled={loadingGlobal}
          >
            <i className="bi bi-arrow-clockwise" /> Refresh
          </button>
          <button
            type="button"
            className="btn-itfa btn-gold"
            onClick={() => navigate('/filings/new')}
          >
            <i className="bi bi-plus-lg" /> New ITFA Filing
          </button>
        </div>
      </div>

      {activeYearRule && activeYearRule.verificationStatus !== 'verified' && (
        <div className="notice">
          <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
            <div>
              <strong>
                <i className="bi bi-exclamation-circle me-2" />
                Assessment Year {selectedAssessmentYear} Tax Rules:{' '}
                <span className="text-uppercase">{activeYearRule.verificationStatus}</span>
              </strong>
              <div className="small mt-1">
                Verified tax brackets &amp; reliefs are required before official tax liability
                can be calculated or submitted for {selectedAssessmentYear}.
              </div>
            </div>
            <Link to="/settings" className="btn-itfa btn-sm-itfa">
              Configure in Settings &amp; ITFA Rules
            </Link>
          </div>
        </div>
      )}

      {loadingGlobal ? (
        <LoadingSpinner text="Loading live ITFA dashboard metrics from Firestore..." />
      ) : (
        <>
          {/* 4 Main Summary Cards */}
          <div className="grid g4 mb-4">
            <div className="glass stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="small muted text-uppercase fw-semibold">
                    Total ITFA Cases
                  </div>
                  <div className="stat mt-2">{stats.totalCases}</div>
                  <small className="muted d-block mt-1">
                    {clients.length} registered taxpayer(s)
                  </small>
                </div>
                <div className="card-icon">
                  <i className="bi bi-folder2-open" />
                </div>
              </div>
            </div>

            <div className="glass stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="small muted text-uppercase fw-semibold">
                    Pending Filings
                  </div>
                  <div className="stat mt-2" style={{ color: '#FBBF24' }}>
                    {stats.pendingFilings}
                  </div>
                  <small className="muted d-block mt-1">
                    Draft &amp; Pending Documents
                  </small>
                </div>
                <div className="card-icon">
                  <i className="bi bi-hourglass-split" />
                </div>
              </div>
            </div>

            <div className="glass stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="small muted text-uppercase fw-semibold">
                    Filed Returns
                  </div>
                  <div className="stat mt-2" style={{ color: 'var(--cyan)' }}>
                    {stats.filedReturns}
                  </div>
                  <small className="muted d-block mt-1">
                    Filed &amp; Paid returns
                  </small>
                </div>
                <div className="card-icon cyan">
                  <i className="bi bi-check2-circle" />
                </div>
              </div>
            </div>

            <div className="glass stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div className="w-100">
                  <div className="small muted text-uppercase fw-semibold">
                    Tax Payable / Refund
                  </div>
                  <div className="mt-2">
                    <div className="d-flex justify-content-between align-items-baseline">
                      <span className="small muted">Payable:</span>
                      <strong style={{ color: 'var(--gold)' }}>
                        {formatLKR(stats.totalPayable)}
                      </strong>
                    </div>
                    <div className="d-flex justify-content-between align-items-baseline mt-1">
                      <span className="small muted">Refund:</span>
                      <strong style={{ color: 'var(--emerald)' }}>
                        {formatLKR(stats.totalRefund)}
                      </strong>
                    </div>
                  </div>
                  <small className="muted d-block mt-1">
                    Verified calculations only
                  </small>
                </div>
                <div className="card-icon emerald ms-2">
                  <i className="bi bi-cash-coin" />
                </div>
              </div>
            </div>
          </div>

          {/* Visual Analytics Charts */}
          <div className="grid g2 mb-4">
            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="mb-0">Assessment-Year Filing Summary</h3>
                <span className="badge-itfa gold">By Year</span>
              </div>
              <div className="chart-box">
                <Bar data={yearSummaryData} options={commonBarOptions} />
              </div>
            </div>

            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="mb-0">Filing Status Distribution</h3>
                <span className="badge-itfa cyan">Status</span>
              </div>
              <div className="chart-box d-flex justify-content-center">
                <Doughnut
                  data={statusChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { color: CHART_TEXT } } },
                  }}
                />
              </div>
            </div>

            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="mb-0">Income Category Distribution</h3>
                <span className="badge-itfa cyan">Income Mix</span>
              </div>
              <div className="chart-box">
                <Bar data={incomeCategoryData} options={commonBarOptions} />
              </div>
            </div>

            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="mb-0">Tax Payable vs Refund (LKR)</h3>
                <span className="badge-itfa ok">Verified Rules</span>
              </div>
              <div className="chart-box">
                <Bar data={payableVsRefundData} options={commonBarOptions} />
              </div>
            </div>
          </div>

          {/* Staff-wise Activity + Recent Filings */}
          <div className="grid g2">
            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="mb-0">Staff-wise Filing Activity</h3>
                <Link to="/staff" className="small">
                  Manage Staff &rarr;
                </Link>
              </div>
              {staffActivityData.labels.length === 0 ? (
                <div className="py-5 text-center muted">
                  No staff filing activity recorded yet.
                </div>
              ) : (
                <div className="chart-box">
                  <Bar
                    data={staffActivityData}
                    options={{
                      ...commonBarOptions,
                      indexAxis: 'y',
                    }}
                  />
                </div>
              )}
            </div>

            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="mb-0">Recent ITFA Filings</h3>
                <Link to="/filings" className="small">
                  View All &rarr;
                </Link>
              </div>
              {filteredFilings.length === 0 ? (
                <EmptyState
                  icon="bi-file-earmark-plus"
                  title="No ITFA filings yet"
                  description="Create your first Individual Income Tax Filing Annual record or register a taxpayer to begin."
                  action={
                    <Link to="/filings/new" className="btn-itfa btn-gold btn-sm-itfa">
                      New ITFA Filing
                    </Link>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="itfa-table">
                    <thead>
                      <tr>
                        <th>Taxpayer</th>
                        <th>Year</th>
                        <th>Status</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFilings.slice(0, 6).map((f) => (
                        <tr key={f.id}>
                          <td>
                            <Link to={`/filings/${f.id}`} className="fw-semibold">
                              {f.clientName}
                            </Link>
                            <div className="small muted">TIN: {f.tinNumber}</div>
                          </td>
                          <td>{f.assessmentYear}</td>
                          <td>
                            <StatusBadge status={f.filingStatus} />
                          </td>
                          <td className="small muted">{formatDateTime(f.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
