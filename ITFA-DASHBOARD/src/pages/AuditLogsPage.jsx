import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAuditLogs } from '../services/firestoreService';
import { useITFA } from '../context/ITFAContext';
import { formatDateTime } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const ACTION_BADGE = {
  FILING_CREATED: 'ok', FILING_UPDATED: 'cyan', FILING_SUBMITTED: 'ok',
  FILING_DELETED: 'bad', STATUS_CHANGED: 'warn', DOCUMENT_UPLOADED: 'cyan',
  DOCUMENT_REPLACED: 'cyan', DOCUMENT_REMOVED: 'bad', TAXPAYER_CREATED: 'ok',
  TAXPAYER_UPDATED: 'cyan', STAFF_CREATED: 'ok', STAFF_UPDATED: 'cyan',
  STAFF_DEACTIVATED: 'bad', ITFA_RULES_CHANGED: 'warn',
};

const PAGE_SIZE = 25;

export default function AuditLogsPage() {
  const { isFirebaseConfigured, showFlash } = useITFA();
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [actionFilter, setAction] = useState('ALL');
  const [page, setPage]       = useState(1);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await listAuditLogs();
      setLogs(data);
    } catch (err) {
      showFlash(err.message || 'Failed to load audit logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isFirebaseConfigured) loadLogs(); else setLoading(false); }, [isFirebaseConfigured]); // eslint-disable-line

  const allActions = useMemo(() => ['ALL', ...new Set(logs.map((l) => l.action))].sort(), [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
      if (q) {
        const hay = `${l.action||''} ${l.description||''} ${l.staffName||''} ${l.relatedId||''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h1 className="mb-1">Audit Logs</h1>
          <p className="mb-0">{filtered.length} of {logs.length} activity record(s)</p>
        </div>
        <button className="btn-itfa" onClick={loadLogs} disabled={loading}>
          <i className="bi bi-arrow-clockwise" /> Refresh
        </button>
      </div>

      <div className="notice notice-cyan mb-3 small">
        <i className="bi bi-shield-lock me-2" />
        <strong>Audit logs are append-only.</strong> They cannot be edited or deleted through the UI. All significant filing, taxpayer, document, and settings actions are recorded automatically.
      </div>

      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
            <div className="field mb-0">
              <label>Search Logs</label>
              <input type="text" placeholder="Search by action, description, staff, or ID…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
          <div className="col-md-4">
            <div className="field mb-0">
              <label>Action Type</label>
              <select value={actionFilter} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
                {allActions.map((a) => <option key={a} value={a}>{a === 'ALL' ? 'All Actions' : a}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-3">
            <button className="btn-itfa btn-sm-itfa" onClick={() => { setSearch(''); setAction('ALL'); setPage(1); }}>Clear</button>
          </div>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading audit logs…" /> :
        paged.length === 0 ? (
          <EmptyState icon="bi-shield-check" title="No audit logs found" description={logs.length === 0 ? 'No activities have been recorded yet.' : 'No logs match the current filter.'} />
        ) : (
          <div className="glass">
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Activity ID</th>
                    <th>Action</th>
                    <th>Description</th>
                    <th>Related ID</th>
                    <th>Type</th>
                    <th>Staff</th>
                    <th>Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((l) => (
                    <tr key={l.id}>
                      <td className="small muted">{l.activityId || l.id}</td>
                      <td><span className={`badge-itfa ${ACTION_BADGE[l.action] || 'muted'}`}>{l.action}</span></td>
                      <td className="small">{l.description}</td>
                      <td className="small">
                        {l.relatedType === 'itfa_filing' && l.relatedId
                          ? <Link to={`/filings/${l.relatedId}`} className="text-info">{l.relatedId}</Link>
                          : l.relatedType === 'client' && l.relatedId
                          ? <Link to={`/taxpayers/${l.relatedId}`} className="text-info">{l.relatedId}</Link>
                          : <span>{l.relatedId || '—'}</span>
                        }
                      </td>
                      <td className="small muted">{l.relatedType || '—'}</td>
                      <td className="small">{l.staffName || l.staffCode || '—'}</td>
                      <td className="small muted">{formatDateTime(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pager mt-3">
              <span className="small muted">Page {page} of {totalPages} ({filtered.length} records)</span>
              <div className="d-flex gap-1">
                <button className="btn-itfa btn-sm-itfa" onClick={() => setPage(1)} disabled={page === 1}><i className="bi bi-chevron-double-left" /></button>
                <button className="btn-itfa btn-sm-itfa" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}><i className="bi bi-chevron-left" /></button>
                <button className="btn-itfa btn-sm-itfa" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}><i className="bi bi-chevron-right" /></button>
                <button className="btn-itfa btn-sm-itfa" onClick={() => setPage(totalPages)} disabled={page === totalPages}><i className="bi bi-chevron-double-right" /></button>
              </div>
            </div>
          </div>
        )
      }
    </div>
  );
}
