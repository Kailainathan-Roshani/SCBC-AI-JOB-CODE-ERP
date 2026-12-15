import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { F20_BASE, ROLES, STATUS, STATUS_LIST } from '../constants/f20Constants.js';
import useF20Applications from '../hooks/useF20Applications.js';
import useF20User from '../hooks/useF20User.js';
import { formatDate } from '../utils/format.js';
import { canAdminReview, canCreate, canEditForm } from '../utils/workflow.js';

const PAGE_SIZE = 10;

const PRESETS = {
  all: {
    title: 'Application Management',
    subtitle: 'Search, filter, and manage F20 application records',
    statuses: null,
    defaultStatus: '',
    allowFilter: true,
  },
  reviews: {
    title: 'Review & Verification Queue',
    subtitle: 'Submitted, Under Review, and Resubmitted F20 records',
    statuses: [STATUS.SUBMITTED, STATUS.UNDER_REVIEW, STATUS.RESUBMITTED],
    defaultStatus: '',
    allowFilter: true,
  },
  corrections: {
    title: 'Corrections Required',
    subtitle: 'Applications returned to staff with administrative comments',
    statuses: [STATUS.CORRECTION],
    defaultStatus: STATUS.CORRECTION,
    allowFilter: false,
  },
  approved: {
    title: 'Approved & Completed Records',
    subtitle: 'Approved applications awaiting completion and finalized records',
    statuses: [STATUS.APPROVED, STATUS.COMPLETED],
    defaultStatus: '',
    allowFilter: true,
  },
};

export default function F20Applications({ preset = 'all' }) {
  const user = useF20User();
  const { apps, loading, error } = useF20Applications(user);
  const cfg = PRESETS[preset] || PRESETS.all;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(cfg.defaultStatus);
  const [page, setPage] = useState(1);
  const isAdmin = user?.role === ROLES.ADMIN;

  useEffect(() => {
    setStatusFilter(cfg.defaultStatus);
    setPage(1);
  }, [preset, cfg.defaultStatus]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (cfg.statuses && !cfg.statuses.includes(a.status)) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (!q) return true;
      return [
        a.refNo, a.client?.fullName, a.client?.contactNumber, a.client?.identificationNo,
        a.f20Details?.requestTitle, a.f20Details?.serviceCategory,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [apps, cfg.statuses, statusFilter, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filterOptions = cfg.statuses || STATUS_LIST;

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">{cfg.title}</h4>
          <small className="text-muted">{cfg.subtitle}</small>
        </div>
        <div className="d-flex gap-2">
          {canCreate(user) && <Link to={`${F20_BASE}/new`} className="btn btn-primary">+ New F20 Application</Link>}
          <Link to={F20_BASE} className="btn btn-outline-secondary">Dashboard</Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className={cfg.allowFilter ? 'col-md-6' : 'col-md-10'}>
              <input
                className="form-control"
                placeholder="Search Ref ID, client name, ID, or subject"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                aria-label="Search applications"
              />
            </div>
            {cfg.allowFilter && (
              <div className="col-md-4">
                <select
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  aria-label="Filter by status"
                >
                  <option value="">All statuses</option>
                  {filterOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            <div className="col-md-2 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => { setSearch(''); setStatusFilter(cfg.defaultStatus); setPage(1); }}
              >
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
                    <th>Ref ID</th>
                    <th>Client</th>
                    <th>Service Subject</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    {preset === 'corrections' && <th>Review Comments</th>}
                    {isAdmin && <th>Staff</th>}
                    <th>Created</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td><Link to={`${F20_BASE}/${a.id}`}>{a.refNo}</Link></td>
                      <td>{a.client?.fullName || '-'}</td>
                      <td className="text-truncate" style={{ maxWidth: 220 }}>{a.f20Details?.requestTitle || '-'}</td>
                      <td className="small">{a.f20Details?.serviceCategory || '-'}</td>
                      <td><PriorityBadge priority={a.f20Details?.priority} /></td>
                      <td><StatusBadge status={a.status} /></td>
                      {preset === 'corrections' && (
                        <td className="small text-warning-emphasis" style={{ maxWidth: 260 }}>{a.review?.comments || '-'}</td>
                      )}
                      {isAdmin && <td>{a.createdByName}</td>}
                      <td>{formatDate(a.createdAt)}</td>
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
                  {!rows.length && (
                    <tr>
                      <td colSpan={9 + (preset === 'corrections' ? 1 : 0) + (isAdmin ? 1 : 0)} className="text-center text-muted py-4">
                        No applications match this view.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {pages > 1 && (
            <div className="d-flex justify-content-between align-items-center">
              <small className="text-muted">{filtered.length} record(s)</small>
              <div className="btn-group">
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled>{current} / {pages}</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
