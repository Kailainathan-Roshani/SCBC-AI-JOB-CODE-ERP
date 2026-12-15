import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { F20_BASE } from '../constants/f20Constants.js';
import useF20Activity from '../hooks/useF20Activity.js';
import useF20User from '../hooks/useF20User.js';
import { formatDateTime } from '../utils/format.js';

export default function F20Activity() {
  const user = useF20User();
  const { items, loading, error } = useF20Activity(user);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const actions = useMemo(
    () => [...new Set(items.map((i) => i.action).filter(Boolean))],
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (actionFilter && i.action !== actionFilter) return false;
      if (!q) return true;
      return [i.refNo, i.action, i.actorName, i.comment, i.toStatus]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [items, actionFilter, search]);

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">Activity History</h4>
          <small className="text-muted">Immutable operational log across F20 applications (SOP Section 11)</small>
        </div>
        <Link to={F20_BASE} className="btn btn-outline-secondary btn-sm">Back to Dashboard</Link>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <input
                className="form-control"
                placeholder="Search Ref ID, actor, action, or comments"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search activity"
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                aria-label="Filter by action"
              >
                <option value="">All actions</option>
                {actions.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button type="button" className="btn btn-outline-secondary" onClick={() => { setSearch(''); setActionFilter(''); }}>
                Clear
              </button>
            </div>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Ref ID</th>
                    <th>Action</th>
                    <th>Status</th>
                    <th>Actor</th>
                    <th>Details / Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td className="small text-nowrap">{formatDateTime(item.at)}</td>
                      <td>
                        {item.appId ? <Link to={`${F20_BASE}/${item.appId}`}>{item.refNo || item.appId}</Link> : (item.refNo || '-')}
                      </td>
                      <td className="fw-semibold small">{item.action}</td>
                      <td><StatusBadge status={item.toStatus} /></td>
                      <td className="small">{item.actorName || item.actorUid} ({item.actorRole})</td>
                      <td className="small">{item.comment || '-'}</td>
                    </tr>
                  ))}
                  {!filtered.length && (
                    <tr><td colSpan={6} className="text-center text-muted py-4">No activity records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
