import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileEdit,
  FilePlus2,
  FolderKanban,
  RotateCcw,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import F03StatCard from '../components/F03StatCard.jsx';
import { F03StatusBadge } from '../components/F03WorkflowStatus.jsx';
import { listApplications } from '../services/f03Service.js';
import { formatDateTime } from '../utils/formatters.js';

export default function F03Dashboard() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickSearch, setQuickSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const rows = await listApplications({ includeDeleted: false });
        if (!cancelled) setApps(rows);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load F03 dashboard data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => {
    const by = (s) => apps.filter((a) => a.currentStatus === s).length;
    return {
      total: apps.length,
      draft: by('Draft'),
      awaitingPrior: by('Awaiting ROC Prior Approval'),
      priorReceived: by('Prior Approval Received'),
      srPassed: by('Special Resolution Passed'),
      submitted: by('Submitted to ROC'),
      resubmit: by('Resubmission Required'),
      approved: by('Approved'),
      rejected: by('Rejected'),
      completed: by('Completed'),
    };
  }, [apps]);

  const searchedApps = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) => {
      const reg = (a.companyDetails?.registrationNumber || '').toLowerCase();
      const name = (a.companyDetails?.companyName || '').toLowerCase();
      const prop = (a.proposedNames?.proposedName1 || '').toLowerCase();
      const id = (a.applicationId || '').toLowerCase();
      return reg.includes(q) || name.includes(q) || prop.includes(q) || id.includes(q);
    });
  }, [apps, quickSearch]);

  const recentCreated = useMemo(
    () => [...searchedApps].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 5),
    [searchedApps]
  );

  const recentlyUpdated = useMemo(
    () => [...searchedApps].slice(0, 6),
    [searchedApps]
  );

  const pendingApps = useMemo(
    () => searchedApps.filter((a) => !['Completed', 'Rejected'].includes(a.currentStatus)),
    [searchedApps]
  );

  const statusBars = [
    { label: 'Draft', count: counts.draft, color: '#94A3B8' },
    { label: 'Awaiting ROC Prior Approval', count: counts.awaitingPrior, color: '#EAB308' },
    { label: 'Prior Approval Received', count: counts.priorReceived, color: '#22D3EE' },
    { label: 'Special Resolution Passed', count: counts.srPassed, color: '#A855F7' },
    { label: 'Submitted to ROC', count: counts.submitted, color: '#3B82F6' },
    { label: 'Resubmission Required', count: counts.resubmit, color: '#F97316' },
    { label: 'Approved', count: counts.approved, color: '#10B981' },
    { label: 'Rejected', count: counts.rejected, color: '#F87171' },
    { label: 'Completed', count: counts.completed, color: '#059669' },
  ];

  const goFilter = (status) => {
    navigate(`/f03/records${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  };

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>F03 Dashboard</h2>
          <p>Form 03 Company Name Change Applications — Live Firestore Summary</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', minWidth: 230 }}>
            <input
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Quick search company / reg no..."
            />
          </div>
          <Link to="/f03/new" className="f03-btn f03-btn-gold">
            <FilePlus2 size={15} /> New F03 Application
          </Link>
        </div>
      </div>

      {error && <div className="f03-alert f03-alert-err">{error}</div>}

      {counts.resubmit > 0 && (
        <div className="f03-alert f03-alert-warn">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Workflow Alert:</strong> {counts.resubmit} application{counts.resubmit > 1 ? 's require' : ' requires'} resubmission/corrections.
          </div>
          <button type="button" className="f03-btn f03-btn-gold" style={{ padding: '4px 10px' }} onClick={() => goFilter('Resubmission Required')}>
            Review Now
          </button>
        </div>
      )}

      <div className="f03-kpi-grid">
        <F03StatCard label="Total Applications" value={loading ? '…' : counts.total} icon={FolderKanban} color="#F8FAFC" onClick={() => goFilter('')} />
        <F03StatCard label="Draft Applications" value={loading ? '…' : counts.draft} icon={FileEdit} color="#CBD5E1" onClick={() => goFilter('Draft')} />
        <F03StatCard label="Awaiting Prior Approval" value={loading ? '…' : counts.awaitingPrior} icon={Clock} color="#FDE047" onClick={() => goFilter('Awaiting ROC Prior Approval')} />
        <F03StatCard label="Prior Approval Received" value={loading ? '…' : counts.priorReceived} icon={CheckCircle2} color="#67E8F9" onClick={() => goFilter('Prior Approval Received')} />
        <F03StatCard label="Submitted to ROC" value={loading ? '…' : counts.submitted} icon={Send} color="#93C5FD" onClick={() => goFilter('Submitted to ROC')} />
        <F03StatCard label="Resubmission Required" value={loading ? '…' : counts.resubmit} icon={RotateCcw} color="#FDBA74" onClick={() => goFilter('Resubmission Required')} />
        <F03StatCard label="Approved Applications" value={loading ? '…' : counts.approved} icon={CheckCircle2} color="#6EE7B7" onClick={() => goFilter('Approved')} />
        <F03StatCard label="Rejected Applications" value={loading ? '…' : counts.rejected} icon={XCircle} color="#FCA5A5" onClick={() => goFilter('Rejected')} />
        <F03StatCard label="Completed Applications" value={loading ? '…' : counts.completed} icon={FileCheck2} color="#34D399" onClick={() => goFilter('Completed')} />
      </div>

      <div className="f03-grid-2">
        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15 }}>Application Status Overview</h3>
          {counts.total === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: 13 }}>No F03 applications recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {statusBars.map((b) => {
                const pct = counts.total ? Math.round((b.count / counts.total) * 100) : 0;
                return (
                  <div key={b.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span>{b.label}</span>
                      <span style={{ color: '#94A3B8' }}>{b.count} ({pct}%)</span>
                    </div>
                    <div className="f03-bar-track">
                      <div className="f03-bar-fill" style={{ width: `${pct}%`, background: b.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="f03-card">
          <h3 style={{ marginTop: 0, fontSize: 15 }}>Quick Actions</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16 }}>
            <Link to="/f03/new" className="f03-btn f03-btn-gold" style={{ justifyContent: 'center' }}>
              <FilePlus2 size={15} /> Create F03 Draft
            </Link>
            <Link to="/f03/records" className="f03-btn" style={{ justifyContent: 'center' }}>
              <Building2 size={15} /> All Company Records
            </Link>
            <Link to="/f03/documents" className="f03-btn" style={{ justifyContent: 'center' }}>
              <Search size={15} /> Document Repository
            </Link>
            <Link to="/f03/history" className="f03-btn" style={{ justifyContent: 'center' }}>
              <Clock size={15} /> Audit &amp; History
            </Link>
          </div>

          <h4 style={{ margin: '10px 0 8px', fontSize: 14 }}>Pending Applications ({pendingApps.length})</h4>
          <div className="f03-table-wrap">
            <table className="f03-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Reg. No.</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingApps.slice(0, 5).map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link to={`/f03/applications/${a.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {a.companyDetails?.companyName || 'Unnamed'}
                      </Link>
                    </td>
                    <td>{a.companyDetails?.registrationNumber || '—'}</td>
                    <td><F03StatusBadge status={a.currentStatus} /></td>
                  </tr>
                ))}
                {!pendingApps.length && (
                  <tr><td colSpan={3} style={{ color: '#94A3B8', textAlign: 'center' }}>No pending applications.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="f03-grid-2">
        <div className="f03-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Recent Applications</h3>
            <Link to="/f03/records" style={{ fontSize: 12, color: '#22D3EE' }}>View All</Link>
          </div>
          <div className="f03-table-wrap">
            <table className="f03-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Company Name</th>
                  <th>Proposed Name 1</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentCreated.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link to={`/f03/applications/${a.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {a.applicationId || a.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td>{a.companyDetails?.companyName || '—'}</td>
                    <td>{a.proposedNames?.proposedName1 || '—'}</td>
                    <td><F03StatusBadge status={a.currentStatus} /></td>
                  </tr>
                ))}
                {!recentCreated.length && (
                  <tr><td colSpan={4} style={{ color: '#94A3B8', textAlign: 'center' }}>No applications yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="f03-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Recently Updated Applications</h3>
            <Link to="/f03/history" style={{ fontSize: 12, color: '#22D3EE' }}>History</Link>
          </div>
          <div className="f03-table-wrap">
            <table className="f03-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentlyUpdated.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link to={`/f03/applications/${a.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                        {a.companyDetails?.companyName || 'Unnamed'}
                      </Link>
                    </td>
                    <td><F03StatusBadge status={a.currentStatus} /></td>
                    <td>{formatDateTime(a.updatedAt)}</td>
                  </tr>
                ))}
                {!recentlyUpdated.length && (
                  <tr><td colSpan={3} style={{ color: '#94A3B8', textAlign: 'center' }}>No recent updates.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
