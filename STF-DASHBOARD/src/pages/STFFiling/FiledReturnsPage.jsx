import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Eye, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate, formatLKR } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import FilingDetailModal from '../../components/FilingDetailModal';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';

export default function FiledReturnsPage() {
  const { filings, appSettings, loading } = useApp();
  const [search, setSearch] = useState('');
  const [quarter, setQuarter] = useState('');
  const [year, setYear] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [viewFiling, setViewFiling] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const filedReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filings.filter((f) => {
      if (f.filingStatus !== 'Filed' && f.filingStatus !== 'Paid') return false;
      if (q) {
        const hit =
          (f.companyName || '').toLowerCase().includes(q) ||
          (f.tinNumber || '').toLowerCase().includes(q) ||
          (f.irdAcknowledgementNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (quarter && f.quarter !== quarter) return false;
      if (year && f.assessmentYear !== year) return false;
      if (paymentFilter && (f.paymentStatus || 'Unpaid') !== paymentFilter) return false;
      return true;
    });
  }, [filings, search, quarter, year, paymentFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Submitted IRD Returns</span>
          <h1>Filed Returns ({filedReturns.length})</h1>
          <p style={{ marginBottom: 0 }}>
            Successfully submitted SSCL returns with acknowledgement numbers and separate payment tracking.
          </p>
        </div>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Company / TIN / Ack. No.</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
              />
              <input
                type="text"
                style={{ paddingLeft: '2.1rem' }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Assessment Year</label>
            <select value={year} onChange={(e) => setYear(e.target.value)}>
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
            <select value={quarter} onChange={(e) => setQuarter(e.target.value)}>
              <option value="">All Quarters</option>
              <option value="Q1">Q1</option>
              <option value="Q2">Q2</option>
              <option value="Q3">Q3</option>
              <option value="Q4">Q4</option>
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Payment Status</label>
            <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              <option value="">All</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Nil Return">Nil Return</option>
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => {
                setSearch('');
                setQuarter('');
                setYear('');
                setPaymentFilter('');
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      <div className="glass">
        {loading ? (
          <div className="empty-state">Loading filed returns...</div>
        ) : filedReturns.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={34} style={{ color: 'var(--cyan)', marginBottom: '.5rem' }} />
            <h3>No Filed Returns Yet</h3>
            <p>Submit a completed STF filing to track its IRD acknowledgement and payment status here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>TIN</th>
                  <th>Assessment Year</th>
                  <th>Quarter</th>
                  <th>Filing Date</th>
                  <th>Acknowledgement No.</th>
                  <th>SSCL Payable</th>
                  <th>Payment Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filedReturns.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.companyName}</strong>
                    </td>
                    <td className="mono">{f.tinNumber}</td>
                    <td>{f.assessmentYear}</td>
                    <td>{f.quarter}</td>
                    <td>{formatDate(f.filingDate)}</td>
                    <td className="mono">{f.irdAcknowledgementNumber || '—'}</td>
                    <td>
                      <strong>{formatLKR(f.ssclPayable)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={f.paymentStatus || 'Unpaid'} />
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => setViewFiling(f)}>
                        <Eye size={13} /> View / Payment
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
