import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { DEFAULT_ASSESSMENT_YEARS } from '../utils/constants';
import { formatDateTime, formatLKR } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function FilingHistoryPage() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { filings, clients, settings, loadingGlobal } = useITFA();
  const [search, setSearch] = useState('');
  const [yearFilter, setYear] = useState('ALL');

  const years = settings?.assessmentYears?.length ? settings.assessmentYears : DEFAULT_ASSESSMENT_YEARS;

  const client = useMemo(() => clientId ? clients.find((c) => c.id === clientId) : null, [clients, clientId]);

  // Group filings by taxpayer
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const yr = yearFilter;

    // If we have a specific clientId, only show that taxpayer
    const relevantFilings = clientId
      ? filings.filter((f) => f.clientId === clientId)
      : filings;

    const map = new Map();
    for (const f of relevantFilings) {
      if (yr !== 'ALL' && f.assessmentYear !== yr) continue;
      if (q) {
        const hay = `${f.clientName||''} ${f.tinNumber||''} ${f.nicNumber||''} ${f.clientId||''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      if (!map.has(f.clientId)) {
        const matchClient = clients.find((c) => c.id === f.clientId);
        map.set(f.clientId, { client: matchClient, filings: [] });
      }
      map.get(f.clientId).filings.push(f);
    }

    // Sort each group by assessment year descending
    for (const entry of map.values()) {
      entry.filings.sort((a, b) => String(b.assessmentYear || '').localeCompare(String(a.assessmentYear || '')));
    }

    return Array.from(map.values()).sort((a, b) =>
      String(a.client?.fullName || a.filings[0]?.clientName || '').localeCompare(
        String(b.client?.fullName || b.filings[0]?.clientName || '')
      )
    );
  }, [filings, clients, clientId, search, yearFilter]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING</div>
          <h1 className="mb-1">
            {clientId && client ? `Filing History — ${client.fullName}` : 'Filing History'}
          </h1>
          <p className="mb-0">
            {clientId
              ? 'Complete assessment-year history for this taxpayer.'
              : 'View ITFA filings grouped by taxpayer across all assessment years.'}
          </p>
        </div>
        <div className="d-flex gap-2">
          {clientId && (
            <button className="btn-itfa" onClick={() => navigate('/filing-history')}>
              <i className="bi bi-people" /> All Taxpayers
            </button>
          )}
          {client && (
            <button className="btn-itfa btn-gold" onClick={() => navigate(`/filings/new?clientId=${clientId}`)}>
              <i className="bi bi-file-earmark-plus" /> New Filing
            </button>
          )}
        </div>
      </div>

      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
            <div className="field mb-0">
              <label>Search Taxpayer / TIN / NIC</label>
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

      {loadingGlobal ? <LoadingSpinner text="Loading filing history…" /> :
        grouped.length === 0 ? (
          <EmptyState
            icon="bi-clock-history"
            title="No filing history found"
            description="No ITFA filings match the current search and filter criteria."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {grouped.map(({ client: c, filings: fl }) => {
              const clientName = c?.fullName || fl[0]?.clientName || 'Unknown Taxpayer';
              const clientCode = c?.clientCode || fl[0]?.clientId || '';
              const tin = c?.tinNumber || fl[0]?.tinNumber || '';
              return (
                <div key={clientCode} className="glass">
                  <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="badge-itfa gold">{clientCode}</span>
                        <h3 className="mb-0">
                          {c ? (
                            <Link to={`/taxpayers/${c.id}`}>{clientName}</Link>
                          ) : clientName}
                        </h3>
                      </div>
                      <div className="small muted mt-1">TIN: {tin} • {fl.length} filing(s) across {new Set(fl.map((f) => f.assessmentYear)).size} assessment year(s)</div>
                    </div>
                    {c && (
                      <div className="d-flex gap-2">
                        <button className="btn-itfa btn-sm-itfa" onClick={() => navigate(`/filing-history/${c.id}`)}>
                          <i className="bi bi-clock-history" /> Full History
                        </button>
                        <button className="btn-itfa btn-gold btn-sm-itfa" onClick={() => navigate(`/filings/new?clientId=${c.id}`)}>
                          <i className="bi bi-plus-lg" /> New Year
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="table-wrap">
                    <table className="itfa-table">
                      <thead>
                        <tr>
                          <th>Assessment Year</th>
                          <th>Income Type</th>
                          <th>Total Income</th>
                          <th>Taxable Income</th>
                          <th>Tax Payable</th>
                          <th>Refund</th>
                          <th>Filing Date</th>
                          <th>Acknowledgement</th>
                          <th>Status</th>
                          <th>Staff</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fl.map((f) => (
                          <tr key={f.id}>
                            <td><span className="badge-itfa gold">{f.assessmentYear}</span></td>
                            <td>{f.incomeType || '—'}</td>
                            <td>{formatLKR(f.calculation?.totalIncome)}</td>
                            <td>{f.calculation?.rulesVerified ? formatLKR(f.calculation?.taxableIncome) : <span className="badge-itfa warn">Unverified</span>}</td>
                            <td>{f.calculation?.rulesVerified ? formatLKR(f.calculation?.balanceTaxPayable) : '—'}</td>
                            <td>{f.calculation?.rulesVerified ? formatLKR(f.calculation?.refundAmount) : '—'}</td>
                            <td className="small">{f.filingDetails?.filingDate || '—'}</td>
                            <td className="small">{f.filingDetails?.acknowledgementNumber || '—'}</td>
                            <td><StatusBadge status={f.filingStatus} /></td>
                            <td className="small muted">{f.assignedStaffName || '—'}</td>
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
              );
            })}
          </div>
        )
      }
    </div>
  );
}
