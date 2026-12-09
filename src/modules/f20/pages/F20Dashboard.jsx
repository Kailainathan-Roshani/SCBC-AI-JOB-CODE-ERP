import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import KpiCards from '../components/KpiCards.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { F20_BASE, ROLES, STATUS, STATUS_LIST } from '../constants/f20Constants.js';
import useF20Activity from '../hooks/useF20Activity.js';
import useF20Applications from '../hooks/useF20Applications.js';
import useF20User from '../hooks/useF20User.js';
import { formatDate } from '../utils/format.js';
import { canAdminReview, canCreate, canEditForm } from '../utils/workflow.js';

export default function F20Dashboard() {
  const user = useF20User();
  const { apps, loading, error } = useF20Applications(user);
  const { items: activities, loading: actLoading } = useF20Activity(user);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const isAdmin = user?.role === ROLES.ADMIN;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (!q) return true;
      return [
        a.refNo, a.client?.fullName, a.client?.contactNumber, a.client?.email,
        a.f20Details?.requestTitle, a.f20Details?.serviceCategory,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [apps, search, statusFilter]);

  const pendingReviews = useMemo(
    () => apps.filter((a) => [STATUS.SUBMITTED, STATUS.UNDER_REVIEW, STATUS.RESUBMITTED].includes(a.status)),
    [apps],
  );

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">F20 – Internal Operational Dashboard</h4>
          <small className="text-muted">
            {isAdmin ? 'Administrative overview across all staff F20 applications' : 'Your F20 applications and workflow status'}
          </small>
        </div>
        <div className="d-flex gap-2">
          {canCreate(user) && <Link to={`${F20_BASE}/new`} className="btn btn-primary">+ New F20 Application</Link>}
          <Link to={`${F20_BASE}/reports`} className="btn btn-outline-secondary">Reports</Link>
        </div>
      </div>

      <KpiCards apps={apps} />

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="card mb-3">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <strong>Recent Applications</strong>
              <Link to={`${F20_BASE}/applications`} className="btn btn-sm btn-outline-primary">View All</Link>
            </div>
            <div className="card-body">
              <div className="row g-2 mb-3">
                <div className="col-md-6">
                  <input
                    className="form-control"
                    placeholder="Search Ref ID, client name, or subject"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search applications"
                  />
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="">All statuses</option>
                    {STATUS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-md-2 d-grid">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => { setSearch(''); setStatusFilter(''); }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              {error && <div className="alert alert-danger">{error}</div>}
              {loading ? (
                <div className="text-center py-4"><div className="spinner-border" role="status" /></div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Ref ID</th>
                        <th>Client</th>
                        <th>Subject</th>
                        <th>Priority</th>
                        <th>Status</th>
                        {isAdmin && <th>Staff</th>}
                        <th>Updated</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, 8).map((a) => (
                        <tr key={a.id}>
                          <td><Link to={`${F20_BASE}/${a.id}`}>{a.refNo}</Link></td>
                          <td>{a.client?.fullName || '-'}</td>
                          <td className="text-truncate" style={{ maxWidth: 220 }}>{a.f20Details?.requestTitle || '-'}</td>
                          <td><PriorityBadge priority={a.f20Details?.priority} /></td>
                          <td><StatusBadge status={a.status} /></td>
                          {isAdmin && <td>{a.createdByName}</td>}
                          <td>{formatDate(a.updatedAt || a.createdAt)}</td>
                          <td className="text-end text-nowrap">
                            <Link to={`${F20_BASE}/${a.id}`} className="btn btn-sm btn-outline-primary me-1">
                              {canAdminReview(a, user) ? 'Review' : 'View'}
                            </Link>
                            {canEditForm(a, user) && (
                              <Link to={`${F20_BASE}/${a.id}/edit`} className="btn btn-sm btn-outline-secondary">
                                {a.status === STATUS.CORRECTION ? 'Correct' : 'Edit'}
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                      {!filtered.length && (
                        <tr>
                          <td colSpan={isAdmin ? 8 : 7} className="text-center text-muted py-4">
                            {apps.length ? 'No applications match your filter.' : 'No F20 applications yet.'}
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

        <div className="col-lg-4">
          <div className="card mb-3">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong>Pending Reviews ({pendingReviews.length})</strong>
              <Link to={`${F20_BASE}/reviews`} className="btn btn-sm btn-outline-secondary">Queue</Link>
            </div>
            <div className="card-body">
              {pendingReviews.length ? (
                <ul className="list-group list-group-flush">
                  {pendingReviews.slice(0, 5).map((a) => (
                    <li className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2" key={a.id}>
                      <div className="text-truncate">
                        <Link to={`${F20_BASE}/${a.id}`} className="fw-semibold">{a.refNo}</Link>
                        <div className="small text-muted text-truncate">{a.client?.fullName} — {a.f20Details?.requestTitle}</div>
                      </div>
                      <StatusBadge status={a.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted mb-0">No applications currently awaiting review.</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong>Recent Activity</strong>
              <Link to={`${F20_BASE}/activity`} className="btn btn-sm btn-outline-secondary">All Activity</Link>
            </div>
            <div className="card-body">
              {actLoading ? (
                <div className="text-center py-3"><div className="spinner-border spinner-border-sm" role="status" /></div>
              ) : (
                <ActivityTimeline
                  history={activities.slice(0, 6).reverse().map((x) => ({
                    id: x.id,
                    action: `${x.refNo ? `${x.refNo}: ` : ''}${x.action}`,
                    toStatus: x.toStatus,
                    byName: x.actorName,
                    byRole: x.actorRole,
                    at: x.at,
                    comment: x.comment,
                  }))}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
