import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ACTIVITY_ACTION_LIST, CUR_BASE, ROLES } from '../constants.js';
import useCURActivity from '../hooks/useCURActivity.js';
import useCURUser from '../hooks/useCURUser.js';
import { formatDateTime } from '../utils/format.js';

export default function CURActivity() {
  const user = useCURUser();
  const { items, loading, error } = useCURActivity(user);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (actionFilter && item.action !== actionFilter) return false;
      if (!q) return true;
      return [
        item.referenceNo,
        item.action,
        item.performedByName,
        item.remarks,
        item.toStatus,
      ].some((val) => String(val || '').toLowerCase().includes(q));
    });
  }, [items, actionFilter, search]);

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">CUR Activity History</h4>
          <small className="text-muted">
            {user?.role === ROLES.ADMIN
              ? 'Append-only audit trail across all CUR applications'
              : 'Append-only audit trail for your CUR applications'}
          </small>
        </div>
        <Link to={CUR_BASE} className="btn btn-outline-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <input
                type="search"
                className="form-control"
                placeholder="Search Reference ID, actor, action, or remarks"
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
                {ACTIVITY_ACTION_LIST.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearch('');
                  setActionFilter('');
                }}
              >
                Clear
              </button>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Reference ID</th>
                    <th>Action</th>
                    <th>Transition</th>
                    <th>Performed By</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td className="small text-nowrap">{formatDateTime(item.timestamp)}</td>
                      <td>
                        {item.applicationId ? (
                          <Link to={`${CUR_BASE}/view/${item.applicationId}`}>
                            {item.referenceNo || item.applicationId}
                          </Link>
                        ) : (
                          item.referenceNo || '-'
                        )}
                      </td>
                      <td>
                        <span className="badge bg-dark border">{item.action}</span>
                      </td>
                      <td className="text-nowrap">
                        {item.fromStatus && (
                          <>
                            <StatusBadge status={item.fromStatus} />
                            <span className="mx-1 text-muted">-&gt;</span>
                          </>
                        )}
                        <StatusBadge status={item.toStatus} />
                      </td>
                      <td className="small">
                        {item.performedByName || item.performedBy} ({item.performedByRole})
                      </td>
                      <td className="small">{item.remarks || '-'}</td>
                    </tr>
                  ))}
                  {!filtered.length && (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        No CUR activity records found.
                      </td>
                    </tr>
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
