import React, { useMemo, useState } from 'react';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatLKR } from '../../utils/formatters';
import { exportToCSV } from '../../utils/reportUtils';
import StatusBadge from '../../components/StatusBadge';

export default function ReportsPage() {
  const { filings, companies, appSettings } = useApp();

  const [yearFilter, setYearFilter] = useState('');
  const [quarterFilter, setQuarterFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'quarterly' | 'company'

  const filtered = useMemo(() => {
    return filings.filter((f) => {
      if (yearFilter && f.assessmentYear !== yearFilter) return false;
      if (quarterFilter && f.quarter !== quarterFilter) return false;
      if (companyFilter && f.companyName !== companyFilter) return false;
      if (statusFilter && f.filingStatus !== statusFilter) return false;
      return true;
    });
  }, [filings, yearFilter, quarterFilter, companyFilter, statusFilter]);

  const summary = useMemo(() => {
    const totalFilings = filtered.length;
    const pendingFilings = filtered.filter(
      (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
    ).length;
    const filedReturns = filtered.filter((f) => f.filingStatus === 'Filed').length;
    const paidReturns = filtered.filter((f) => f.filingStatus === 'Paid').length;
    const totalTurnover = filtered.reduce((acc, f) => acc + Number(f.totalTurnover || 0), 0);
    const totalSsclPayable = filtered.reduce((acc, f) => acc + Number(f.ssclPayable || 0), 0);
    const totalPaid = filtered.reduce((acc, f) => acc + Number(f.alreadyPaid || 0), 0);
    const outstandingSscl = filtered.reduce((acc, f) => acc + Number(f.balancePayable || 0), 0);
    return {
      totalFilings,
      pendingFilings,
      filedReturns,
      paidReturns,
      totalTurnover,
      totalSsclPayable,
      totalPaid,
      outstandingSscl,
    };
  }, [filtered]);

  const quarterlyRows = useMemo(() => {
    return ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
      const list = filtered.filter((f) => f.quarter === q);
      return {
        quarter: q,
        count: list.length,
        filed: list.filter((f) => f.filingStatus === 'Filed' || f.filingStatus === 'Paid').length,
        pending: list.filter((f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents').length,
        turnover: list.reduce((a, b) => a + Number(b.totalTurnover || 0), 0),
        ssclPayable: list.reduce((a, b) => a + Number(b.ssclPayable || 0), 0),
        outstanding: list.reduce((a, b) => a + Number(b.balancePayable || 0), 0),
      };
    });
  }, [filtered]);

  const companyRows = useMemo(() => {
    const map = new Map();
    filtered.forEach((f) => {
      const key = f.tinNumber || f.companyName;
      if (!map.has(key)) {
        map.set(key, {
          companyName: f.companyName,
          tinNumber: f.tinNumber,
          count: 0,
          turnover: 0,
          ssclPayable: 0,
          paid: 0,
          outstanding: 0,
        });
      }
      const row = map.get(key);
      row.count += 1;
      row.turnover += Number(f.totalTurnover || 0);
      row.ssclPayable += Number(f.ssclPayable || 0);
      row.paid += Number(f.alreadyPaid || 0);
      row.outstanding += Number(f.balancePayable || 0);
    });
    return Array.from(map.values()).sort((a, b) => b.ssclPayable - a.ssclPayable);
  }, [filtered]);

  const companyNames = useMemo(() => {
    const set = new Set([
      ...companies.map((c) => c.companyName),
      ...filings.map((f) => f.companyName),
    ]);
    return Array.from(set).filter(Boolean).sort();
  }, [companies, filings]);

  function handleExportCSV() {
    const headers = [
      'Company Name',
      'TIN Number',
      'Assessment Year',
      'Quarter',
      'Business Category',
      'Total Turnover (LKR)',
      'Exempt Turnover (LKR)',
      'Liable Turnover (LKR)',
      'SSCL Rate (%)',
      'SSCL Payable (LKR)',
      'Already Paid (LKR)',
      'Outstanding Balance (LKR)',
      'Filing Status',
      'Payment Status',
      'IRD Acknowledgement No',
    ];
    const rows = filtered.map((f) => [
      f.companyName,
      f.tinNumber,
      f.assessmentYear,
      f.quarter,
      f.taxableCategory,
      f.totalTurnover,
      f.exemptTurnover,
      f.liableTurnover,
      f.ssclRate,
      f.ssclPayable,
      f.alreadyPaid,
      f.balancePayable,
      f.filingStatus,
      f.paymentStatus,
      f.irdAcknowledgementNumber || '',
    ]);
    exportToCSV(`stf-sscl-report-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">STF Analytics & Statutory Reporting</span>
          <h1>Reports & Analytics</h1>
          <p style={{ marginBottom: 0 }}>
            Real-time SSCL filing, collection, outstanding balance, and company-wise reports.
          </p>
        </div>
        <div className="row no-print">
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={15} /> Print Report
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass no-print" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Assessment Year</label>
            <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="">All Years</option>
              {(appSettings?.assessmentYears || []).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Quarter</label>
            <select value={quarterFilter} onChange={(e) => setQuarterFilter(e.target.value)}>
              <option value="">All Quarters</option>
              <option value="Q1">Q1</option>
              <option value="Q2">Q2</option>
              <option value="Q3">Q3</option>
              <option value="Q4">Q4</option>
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company</label>
            <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="">All Companies</option>
              {companyNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Pending Documents">Pending Documents</option>
              <option value="Filed">Filed</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => {
                setYearFilter('');
                setQuarterFilter('');
                setCompanyFilter('');
                setStatusFilter('');
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      {/* 10 Report Summary Metrics */}
      <div className="grid g4" style={{ marginBottom: '1.1rem' }}>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>1. Total SSCL Filings</small>
          <div className="stat">{summary.totalFilings}</div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>4. Pending Filings</small>
          <div className="stat" style={{ color: '#FBBF24' }}>
            {summary.pendingFilings}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>5. Filed Returns</small>
          <div className="stat" style={{ color: 'var(--cyan)' }}>
            {summary.filedReturns}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>6. Paid Returns</small>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {summary.paidReturns}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>7. Outstanding SSCL</small>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--bad)' }}>
            {formatLKR(summary.outstandingSscl)}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>8. Total Turnover</small>
          <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{formatLKR(summary.totalTurnover)}</div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>9. Total SSCL Payable</small>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--gold)' }}>
            {formatLKR(summary.totalSsclPayable)}
          </div>
        </div>
        <div className="glass" style={{ padding: '1rem' }}>
          <small>Total SSCL Paid</small>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--emerald)' }}>
            {formatLKR(summary.totalPaid)}
          </div>
        </div>
      </div>

      {/* Report Dimension Tabs */}
      <div className="steps no-print">
        <button
          type="button"
          className={activeTab === 'summary' ? 'active' : ''}
          onClick={() => setActiveTab('summary')}
        >
          Detailed Filings Report ({filtered.length})
        </button>
        <button
          type="button"
          className={activeTab === 'quarterly' ? 'active' : ''}
          onClick={() => setActiveTab('quarterly')}
        >
          2. Quarterly Filings Report
        </button>
        <button
          type="button"
          className={activeTab === 'company' ? 'active' : ''}
          onClick={() => setActiveTab('company')}
        >
          3. Company-wise Filings Report
        </button>
      </div>

      <div className="glass">
        {activeTab === 'summary' && (
          <div className="table-wrap">
            {filtered.length === 0 ? (
              <div className="empty-state">No filing records match the selected report filters.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>TIN</th>
                    <th>Period</th>
                    <th>Turnover</th>
                    <th>Liable Turnover</th>
                    <th>SSCL Payable</th>
                    <th>Outstanding</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((f) => (
                    <tr key={f.id}>
                      <td>{f.companyName}</td>
                      <td className="mono">{f.tinNumber}</td>
                      <td>
                        {f.quarter} {f.assessmentYear}
                      </td>
                      <td>{formatLKR(f.totalTurnover)}</td>
                      <td>{formatLKR(f.liableTurnover)}</td>
                      <td>{formatLKR(f.ssclPayable)}</td>
                      <td>{formatLKR(f.balancePayable)}</td>
                      <td>
                        <StatusBadge status={f.filingStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'quarterly' && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Quarter</th>
                  <th>Total Filings</th>
                  <th>Pending</th>
                  <th>Filed / Paid</th>
                  <th>Total Turnover</th>
                  <th>Total SSCL Payable</th>
                  <th>Outstanding SSCL</th>
                </tr>
              </thead>
              <tbody>
                {quarterlyRows.map((r) => (
                  <tr key={r.quarter}>
                    <td>
                      <strong>{r.quarter}</strong>
                    </td>
                    <td>{r.count}</td>
                    <td>{r.pending}</td>
                    <td>{r.filed}</td>
                    <td>{formatLKR(r.turnover)}</td>
                    <td>{formatLKR(r.ssclPayable)}</td>
                    <td>{formatLKR(r.outstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'company' && (
          <div className="table-wrap">
            {companyRows.length === 0 ? (
              <div className="empty-state">No company data available for the selected filters.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>TIN Number</th>
                    <th>Filings Count</th>
                    <th>Total Turnover</th>
                    <th>SSCL Payable</th>
                    <th>SSCL Paid</th>
                    <th>Outstanding SSCL</th>
                  </tr>
                </thead>
                <tbody>
                  {companyRows.map((r) => (
                    <tr key={r.tinNumber}>
                      <td>
                        <strong>{r.companyName}</strong>
                      </td>
                      <td className="mono">{r.tinNumber}</td>
                      <td>{r.count}</td>
                      <td>{formatLKR(r.turnover)}</td>
                      <td>{formatLKR(r.ssclPayable)}</td>
                      <td>{formatLKR(r.paid)}</td>
                      <td>{formatLKR(r.outstanding)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
