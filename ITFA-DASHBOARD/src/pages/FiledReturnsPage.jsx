import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { DEFAULT_ASSESSMENT_YEARS } from '../utils/constants';
import { formatDateTime, formatLKR, toNumber } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function FiledReturnsPage() {
  const navigate = useNavigate();
  const { filings, settings, selectedAssessmentYear, loadingGlobal, refreshAll } = useITFA();
  const [search, setSearch] = useState('');
  const [yearFilter, setYear] = useState('ALL');
  const [statusFilter, setStatus] = useState('ALL');

  const years = settings?.assessmentYears?.length ? settings.assessmentYears : DEFAULT_ASSESSMENT_YEARS;

  const filed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const yr = yearFilter !== 'ALL' ? yearFilter : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : null;
    return filings.filter((f) => {
      if (f.filingStatus !== 'Filed' && f.filingStatus !== 'Paid') return false;
      if (statusFilter !== 'ALL' && f.filingStatus !== statusFilter) return false;
      if (yr && f.assessmentYear !== yr) return false;
      if (q) {
        const hay = `${f.clientName||''} ${f.tinNumber||''} ${f.nicNumber||''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  }, [filings, search, yearFilter, selectedAssessmentYear, statusFilter]);

  const totals = useMemo(() => {
    let payable = 0, refund = 0;
    for (const f of filed) {
      if (f.calculation?.rulesVerified) {
        payable += toNumber(f.calculation.balanceTaxPayable);
        refund += toNumber(f.calculation.refundAmount);
      }
    }
    return { payable, refund };
  }, [filed]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING</div>
          <h1 className="mb-1">Filed Returns</h1>
          <p className="mb-0">{filed.length} Filed and Paid return(s)</p>
        </div>
        <button className="btn-itfa" onClick={refreshAll} disabled={loadingGlobal}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      </div>

      {/* Summary cards */}
      <div className="grid g4 mb-3">
        <div className="glass stat-card">
          <div className="small muted text-uppercase fw-semibold">Total Filed</div>
          <div className="stat mt-2">{filed.length}</div>
        </div>
        <div className="glass stat-card">
          <div className="small muted text-uppercase fw-semibold">Paid</div>
          <div className="stat mt-2" style={{ color: 'var(--emerald)' }}>
            {filed.filter((f) => f.filingStatus === 'Paid').length}
          </div>
        </div>
        <div className="glass stat-card">
          <div className="small muted text-uppercase fw-semibold">Total Tax Payable</div>
          <div className="mt-2 fw-bold text-warning">{formatLKR(totals.payable)}</div>
        </div>
        <div className="glass stat-card">
          <div className="small muted text-uppercase fw-semibold">Total Refund</div>
          <div className="mt-2 fw-bold text-success">{formatLKR(totals.refund)}</div>
        </div>
      </div>

      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <div className="field mb-0">
              <label>Search Name / TIN / NIC</label>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field mb-0">
              <label>Assessment Year</label>
              <select value={yearFilter} onChange={(e) => setYear(e.target.value)}>
                <option value="ALL">All Years</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-3">
            <div className="field mb-0">
              <label>Status</label>
              <select value={statusFilter} onChange={(e) => setStatus(e.target.value)}>
                <option value="ALL">Filed &amp; Paid</option>
                <option value="Filed">Filed Only</option>
                <option value="Paid">Paid Only</option>
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <button className="btn-itfa btn-sm-itfa" onClick={() => { setSearch(''); setYear('ALL'); setStatus('ALL'); }}>Clear</button>
          </div>
        </div>
      </div>

      {loadingGlobal ? <LoadingSpinner text="Loading filed returns…" /> :
        filed.length === 0 ? (
          <EmptyState icon="bi-check2-circle" title="No filed returns found" description="No Filed or Paid returns match the current filters." />
        ) : (
          <div className="glass">
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th>TIN</th>
                    <th>Year</th>
                    <th>Filing Date</th>
                    <th>Acknowledgement</th>
                    <th>Tax Payable</th>
                    <th>Refund</th>
                    <th>Payment Date</th>
                    <th>Assigned Staff</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filed.map((f) => (
                    <tr key={f.id}>
                      <td><Link to={`/filings/${f.id}`} className="fw-semibold">{f.clientName}</Link></td>
                      <td>{f.tinNumber}</td>
                      <td><span className="badge-itfa gold">{f.assessmentYear}</span></td>
                      <td className="small">{f.filingDetails?.filingDate || formatDateTime(f.submittedAt)}</td>
                      <td className="small">{f.filingDetails?.acknowledgementNumber || '—'}</td>
                      <td>{f.calculation?.rulesVerified ? formatLKR(f.calculation.balanceTaxPayable) : <span className="badge-itfa warn">Unverified</span>}</td>
                      <td>{f.calculation?.rulesVerified ? formatLKR(f.calculation.refundAmount) : '—'}</td>
                      <td className="small">{f.filingDetails?.paymentDate || '—'}</td>
                      <td className="small muted">{f.assignedStaffName || '—'}</td>
                      <td><StatusBadge status={f.filingStatus} /></td>
                      <td>
                        <div className="d-flex gap-1">
                          <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filings/${f.id}`)}><i className="bi bi-eye" /></button>
                          <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filings/${f.id}/edit`)}><i className="bi bi-pencil" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }
    </div>
  );
}
