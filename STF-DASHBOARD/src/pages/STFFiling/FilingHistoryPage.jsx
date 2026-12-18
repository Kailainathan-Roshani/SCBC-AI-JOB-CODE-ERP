import React, { useMemo, useState } from 'react';
import { Eye, History, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate, formatLKR } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import FilingDetailModal from '../../components/FilingDetailModal';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';

export default function FilingHistoryPage() {
  const { filings, companies, appSettings, loading } = useApp();
  const [companyFilter, setCompanyFilter] = useState('');
  const [tinFilter, setTinFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [quarterFilter, setQuarterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewFiling, setViewFiling] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const historyList = useMemo(() => {
    return filings
      .filter((f) => {
        if (companyFilter && f.companyName !== companyFilter) return false;
        if (tinFilter && !(f.tinNumber || '').toLowerCase().includes(tinFilter.trim().toLowerCase()))
          return false;
        if (yearFilter && f.assessmentYear !== yearFilter) return false;
        if (quarterFilter && f.quarter !== quarterFilter) return false;
        if (statusFilter && f.filingStatus !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const dateA = a.quarterEndDate || a.createdAt || '';
        const dateB = b.quarterEndDate || b.createdAt || '';
        return dateB.localeCompare(dateA);
      });
  }, [filings, companyFilter, tinFilter, yearFilter, quarterFilter, statusFilter]);

  const companyNames = useMemo(() => {
    const set = new Set([
      ...companies.map((c) => c.companyName),
      ...filings.map((f) => f.companyName),
    ]);
    return Array.from(set).filter(Boolean).sort();
  }, [companies, filings]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Historical Ledger</span>
          <h1>Filing History</h1>
          <p style={{ marginBottom: 0 }}>
            Chronological company-wise quarterly SSCL filing history preserved across assessment years.
          </p>
        </div>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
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
            <label>TIN Number</label>
            <input
              type="text"
              value={tinFilter}
              onChange={(e) => setTinFilter(e.target.value)}
              placeholder="Filter by TIN..."
            />
          </div>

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
            <label>Filing Status</label>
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
                setCompanyFilter('');
                setTinFilter('');
                setYearFilter('');
                setQuarterFilter('');
                setStatusFilter('');
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      <div className="glass">
        {loading ? (
          <div className="empty-state">Loading filing history...</div>
        ) : historyList.length === 0 ? (
          <div className="empty-state">
            <History size={34} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
            <h3>No Historical Filings</h3>
            <p>Historical quarterly records remain permanently preserved here once created.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>TIN</th>
                  <th>Assessment Year</th>
                  <th>Quarter</th>
                  <th>Period Window</th>
                  <th>Total Turnover</th>
                  <th>SSCL Payable</th>
                  <th>Status</th>
                  <th>Rule Ver.</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {historyList.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.companyName}</strong>
                    </td>
                    <td className="mono">{f.tinNumber}</td>
                    <td>{f.assessmentYear}</td>
                    <td>{f.quarter}</td>
                    <td>
                      <small>
                        {formatDate(f.quarterStartDate)} – {formatDate(f.quarterEndDate)}
                      </small>
                    </td>
                    <td>{formatLKR(f.totalTurnover)}</td>
                    <td>
                      <strong>{formatLKR(f.ssclPayable)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={f.filingStatus} />
                    </td>
                    <td>
                      <span className="badge muted">v{f.taxRuleVersion || 1}</span>
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => setViewFiling(f)}>
                        <Eye size={13} /> Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FilingDetailModal
        filing={viewFiling}
        onClose={() => setViewFiling(null)}
        onPreviewDocument={(d) => setPreviewDoc(d)}
      />
      <DocumentPreviewModal docRecord={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
