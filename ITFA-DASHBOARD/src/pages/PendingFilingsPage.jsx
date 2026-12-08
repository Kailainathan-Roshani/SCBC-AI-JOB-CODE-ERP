import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { DEFAULT_ASSESSMENT_YEARS } from '../utils/constants';
import { formatDateTime } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function PendingFilingsPage() {
  const navigate = useNavigate();
  const { filings, settings, selectedAssessmentYear, loadingGlobal, refreshAll } = useITFA();
  const [search, setSearch] = useState('');
  const [yearFilter, setYear] = useState('ALL');

  const years = settings?.assessmentYears?.length ? settings.assessmentYears : DEFAULT_ASSESSMENT_YEARS;

  const pending = useMemo(() => {
    const q = search.trim().toLowerCase();
    const yr = yearFilter !== 'ALL' ? yearFilter : selectedAssessmentYear !== 'ALL' ? selectedAssessmentYear : null;
    return filings.filter((f) => {
      if (f.filingStatus !== 'Draft' && f.filingStatus !== 'Pending Documents') return false;
      if (yr && f.assessmentYear !== yr) return false;
      if (q) {
        const hay = `${f.clientName||''} ${f.tinNumber||''} ${f.nicNumber||''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  }, [filings, search, yearFilter, selectedAssessmentYear]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING</div>
          <h1 className="mb-1">Pending Filings</h1>
          <p className="mb-0">{pending.length} Draft and Pending Documents filing(s)</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn-itfa" onClick={refreshAll} disabled={loadingGlobal}><i className="bi bi-arrow-clockwise" /> Refresh</button>
          <button className="btn-itfa btn-gold" onClick={() => navigate('/filings/new')}><i className="bi bi-plus-lg" /> New ITFA Filing</button>
        </div>
      </div>

      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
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
          <div className="col-md-2">
            <button className="btn-itfa btn-sm-itfa" onClick={() => { setSearch(''); setYear('ALL'); }}>Clear</button>
          </div>
        </div>
      </div>

      {loadingGlobal ? <LoadingSpinner text="Loading pending filings…" /> :
        pending.length === 0 ? (
          <EmptyState
            icon="bi-hourglass-split"
            title="No pending filings"
            description="All filings are either Filed or Paid. No Draft or Pending Documents filings match the current filters."
            action={<button className="btn-itfa btn-gold" onClick={() => navigate('/filings/new')}><i className="bi bi-plus-lg" /> New ITFA Filing</button>}
          />
        ) : (
          <div className="glass">
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th>TIN</th>
                    <th>Year</th>
                    <th>Status</th>
                    <th>Missing Docs</th>
                    <th>Missing Fields</th>
                    <th>Assigned Staff</th>
                    <th>Last Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map((f) => (
                    <tr key={f.id}>
                      <td><Link to={`/filings/${f.id}`} className="fw-semibold">{f.clientName}</Link></td>
                      <td>{f.tinNumber}</td>
                      <td><span className="badge-itfa gold">{f.assessmentYear}</span></td>
                      <td><StatusBadge status={f.filingStatus} /></td>
                      <td>
                        {f.missingDocuments?.length > 0
                          ? <span className="badge-itfa bad">{f.missingDocuments.length} missing</span>
                          : <span className="badge-itfa ok">None</span>}
                      </td>
                      <td>
                        {f.missingFields?.length > 0
                          ? <span className="badge-itfa warn">{f.missingFields.length} fields</span>
                          : <span className="badge-itfa ok">None</span>}
                      </td>
                      <td className="small muted">{f.assignedStaffName || '—'}</td>
                      <td className="small muted">{formatDateTime(f.updatedAt)}</td>
                      <td>
                        <div className="d-flex gap-1">
                          <button className="btn-itfa btn-sm-itfa btn-gold" onClick={() => navigate(`/filings/${f.id}/edit`)}>
                            <i className="bi bi-pencil" /> Continue
                          </button>
                          <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filings/${f.id}`)}>
                            <i className="bi bi-eye" />
                          </button>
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
