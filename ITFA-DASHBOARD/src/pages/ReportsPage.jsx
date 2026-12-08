import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useITFA } from '../context/ITFAContext';
import { DEFAULT_ASSESSMENT_YEARS, FILING_STATUSES, INCOME_TYPES } from '../utils/constants';
import { formatLKR, toNumber } from '../utils/formatters';
import { exportFilingsToExcel } from '../utils/excelExport';
import LoadingSpinner from '../components/LoadingSpinner';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const CT = '#94A3B8';
const CG = 'rgba(148,163,184,.12)';

export default function ReportsPage() {
  const { filings, staffList, settings, selectedAssessmentYear, loadingGlobal, showFlash } = useITFA();
  const [yearFilter, setYear] = useState('ALL');
  const [exporting, setExporting] = useState(false);

  const years = settings?.assessmentYears?.length ? settings.assessmentYears : DEFAULT_ASSESSMENT_YEARS;

  const baseFilings = useMemo(() => {
    const yr = yearFilter !== 'ALL' ? yearFilter : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : null;
    return yr ? filings.filter((f) => f.assessmentYear === yr) : filings;
  }, [filings, yearFilter, selectedAssessmentYear]);

  const stats = useMemo(() => {
    let totalIncome = 0, totalTaxable = 0, totalPayable = 0, totalRefund = 0;
    for (const f of baseFilings) {
      if (f.calculation?.rulesVerified) {
        totalIncome += toNumber(f.calculation.totalIncome);
        totalTaxable += toNumber(f.calculation.taxableIncome);
        totalPayable += toNumber(f.calculation.balanceTaxPayable);
        totalRefund += toNumber(f.calculation.refundAmount);
      }
    }
    return {
      total: baseFilings.length,
      pending: baseFilings.filter((f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents').length,
      filed: baseFilings.filter((f) => f.filingStatus === 'Filed').length,
      paid: baseFilings.filter((f) => f.filingStatus === 'Paid').length,
      totalIncome, totalTaxable, totalPayable, totalRefund,
    };
  }, [baseFilings]);

  const barOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: CT } } },
    scales: {
      x: { ticks: { color: CT }, grid: { color: CG } },
      y: { beginAtZero: true, ticks: { color: CT, precision: 0 }, grid: { color: CG } },
    },
  };

  const yearSummary = useMemo(() => ({
    labels: years,
    datasets: [{
      label: 'Filings',
      data: years.map((y) => filings.filter((f) => f.assessmentYear === y).length),
      backgroundColor: 'rgba(234,179,8,.7)', borderColor: '#EAB308', borderRadius: 6,
    }],
  }), [filings, years]);

  const statusChart = useMemo(() => ({
    labels: FILING_STATUSES,
    datasets: [{
      data: FILING_STATUSES.map((s) => baseFilings.filter((f) => f.filingStatus === s).length),
      backgroundColor: ['rgba(148,163,184,.65)', 'rgba(251,191,36,.75)', 'rgba(34,211,238,.75)', 'rgba(16,185,129,.8)'],
      borderColor: ['#94A3B8', '#FBBF24', '#22D3EE', '#10B981'], borderWidth: 1,
    }],
  }), [baseFilings]);

  const incomeTypeChart = useMemo(() => ({
    labels: INCOME_TYPES,
    datasets: [{
      label: 'Cases',
      data: INCOME_TYPES.map((t) => baseFilings.filter((f) => f.incomeType === t).length),
      backgroundColor: 'rgba(34,211,238,.7)', borderColor: '#22D3EE', borderRadius: 6,
    }],
  }), [baseFilings]);

  const payRefundByYear = useMemo(() => ({
    labels: years,
    datasets: [
      {
        label: 'Tax Payable (LKR)',
        data: years.map((y) => filings.filter((f) => f.assessmentYear === y && f.calculation?.rulesVerified).reduce((a, f) => a + toNumber(f.calculation.balanceTaxPayable), 0)),
        backgroundColor: 'rgba(234,179,8,.75)', borderColor: '#EAB308', borderRadius: 6,
      },
      {
        label: 'Refund (LKR)',
        data: years.map((y) => filings.filter((f) => f.assessmentYear === y && f.calculation?.rulesVerified).reduce((a, f) => a + toNumber(f.calculation.refundAmount), 0)),
        backgroundColor: 'rgba(16,185,129,.75)', borderColor: '#10B981', borderRadius: 6,
      },
    ],
  }), [filings, years]);

  const staffChart = useMemo(() => {
    const map = new Map(staffList.map((s) => [s.fullName, 0]));
    for (const f of baseFilings) {
      const name = f.assignedStaffName || 'Unassigned';
      map.set(name, (map.get(name) || 0) + 1);
    }
    const entries = Array.from(map.entries()).filter(([, v]) => v > 0);
    return {
      labels: entries.map(([n]) => n),
      datasets: [{ label: 'Filings', data: entries.map(([, v]) => v), backgroundColor: 'rgba(16,185,129,.7)', borderColor: '#10B981', borderRadius: 6 }],
    };
  }, [baseFilings, staffList]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const label = yearFilter !== 'ALL' ? yearFilter : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : 'All-Years';
      const filename = exportFilingsToExcel(baseFilings, label);
      showFlash(`Exported ${baseFilings.length} record(s) to ${filename}`, 'success');
    } catch (err) {
      showFlash(err.message || 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">RECORDS</div>
          <h1 className="mb-1">Reports &amp; Analytics</h1>
          <p className="mb-0">ITFA-specific reports from live Firestore data</p>
        </div>
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <div className="field mb-0 d-flex align-items-center gap-2">
            <label className="small muted mb-0 text-nowrap">Assessment Year:</label>
            <select value={yearFilter} onChange={(e) => setYear(e.target.value)} style={{ width: 'auto' }}>
              <option value="ALL">All Years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <button className="btn-itfa btn-green" onClick={handleExport} disabled={exporting || baseFilings.length === 0}>
            <i className="bi bi-file-earmark-spreadsheet" /> {exporting ? 'Exporting…' : 'Export Excel'}
          </button>
        </div>
      </div>

      {loadingGlobal ? <LoadingSpinner text="Loading ITFA reports…" /> : (
        <>
          {/* Summary cards */}
          <div className="grid g4 mb-4">
            {[
              { label: 'Total Filings', value: stats.total, color: 'var(--gold)' },
              { label: 'Pending', value: stats.pending, color: '#FBBF24' },
              { label: 'Filed Returns', value: stats.filed, color: 'var(--cyan)' },
              { label: 'Paid Returns', value: stats.paid, color: 'var(--emerald)' },
            ].map(({ label, value, color }) => (
              <div key={label} className="glass stat-card">
                <div className="small muted text-uppercase fw-semibold">{label}</div>
                <div className="stat mt-2" style={{ color }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Financial summary */}
          <div className="grid g4 mb-4">
            {[
              { label: 'Total Income (Verified)', value: formatLKR(stats.totalIncome) },
              { label: 'Total Taxable Income', value: formatLKR(stats.totalTaxable) },
              { label: 'Total Tax Payable', value: formatLKR(stats.totalPayable) },
              { label: 'Total Refunds', value: formatLKR(stats.totalRefund) },
            ].map(({ label, value }) => (
              <div key={label} className="glass">
                <div className="small muted text-uppercase fw-semibold">{label}</div>
                <div className="mt-2 fw-bold" style={{ color: 'var(--gold)', fontSize: '1.1rem' }}>{value}</div>
                <div className="small muted mt-1">Verified rules only</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid g2 mb-4">
            <div className="glass">
              <h3 className="mb-3">Assessment-Year Filing Summary</h3>
              <div className="chart-box"><Bar data={yearSummary} options={barOpts} /></div>
            </div>
            <div className="glass">
              <h3 className="mb-3">Filing Status Distribution</h3>
              <div className="chart-box d-flex justify-content-center">
                <Doughnut data={statusChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: CT } } } }} />
              </div>
            </div>
            <div className="glass">
              <h3 className="mb-3">Income Type Distribution</h3>
              <div className="chart-box"><Bar data={incomeTypeChart} options={barOpts} /></div>
            </div>
            <div className="glass">
              <h3 className="mb-3">Tax Payable vs Refund by Year</h3>
              <div className="chart-box"><Bar data={payRefundByYear} options={barOpts} /></div>
            </div>
          </div>

          <div className="glass">
            <h3 className="mb-3">Staff-wise Filing Activity</h3>
            {staffChart.labels.length === 0 ? (
              <p className="muted text-center py-4">No staff filing activity recorded.</p>
            ) : (
              <div className="chart-box"><Bar data={staffChart} options={{ ...barOpts, indexAxis: 'y' }} /></div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
