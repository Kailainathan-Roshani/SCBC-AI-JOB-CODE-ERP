import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import KpiCards from '../components/KpiCards.jsx';
import { PaymentBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { CUR_BASE, REGISTRATION_TYPES, ROLES, STATUS, STATUS_LIST } from '../constants.js';
import useCURApplications from '../hooks/useCURApplications.js';
import useCURUser from '../hooks/useCURUser.js';
import { formatDate } from '../utils/format.js';
import { canCreate, canEditForm } from '../utils/workflow.js';

const PAGE_SIZE = 10;

export default function CURDashboard() {
  const user = useCURUser();
  const { apps, loading, error } = useCURApplications(user);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [registrationFilter, setRegistrationFilter] = useState('');
  const [page, setPage] = useState(1);

  const isAdmin = user?.role === ROLES.ADMIN;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (statusFilter && app.status !== statusFilter) return false;
      if (
        registrationFilter &&
        app.applicantDetails?.registrationType !== registrationFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [
        app.referenceNo,
        app.applicantDetails?.businessName,
        app.applicantDetails?.brPvNumber,
        app.taxBankDetails?.tinNumber,
      ].some((val) => String(val || '').toLowerCase().includes(q));
    });
  }, [apps, statusFilter, registrationFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setRegistrationFilter('');
    setPage(1);
  };

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">CUR — Customs Registration</h4>
          <small className="text-muted">
            {isAdmin
              ? 'All Customs Registration applications across staff'
              : 'Your Customs Registration applications'}
          </small>
        </div>
        {canCreate(user) && (
          <Link to={`${CUR_BASE}/new`} className="btn btn-primary">
            + New CUR Application
          </Link>
        )}
      </div>

      <KpiCards apps={apps} />

      <div className="card">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-5">
              <input
                type="search"
                className="form-control"
                placeholder="Search by Reference ID, Business Name, BR/PV No, or TIN"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                aria-label="Search applications"
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={registrationFilter}
                onChange={(e) => {
                  setRegistrationFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by registration type"
              >
                <option value="">All registration types</option>
                {REGISTRATION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-1 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={clearFilters}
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
                <span className="visually-hidden">Loading applications...</span>
              </div>
              <p className="text-muted mt-2 mb-0">Loading CUR applications...</p>
            </div>
          ) : apps.length === 0 ? (
            <div className="text-center py-5">
              <h6 className="mb-2">No Customs Registration applications found</h6>
              <p className="text-muted mb-3">
                {isAdmin
                  ? 'No staff CUR applications have been created in Firestore yet.'
                  : 'You have not created any CUR applications yet. Start a new application to begin.'}
              </p>
              {canCreate(user) && (
                <Link to={`${CUR_BASE}/new`} className="btn btn-primary">
                  + Create First CUR Application
                </Link>
              )}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Reference ID</th>
                    <th>Business / Company Name</th>
                    <th>BR / PV No</th>
                    <th>Registration Type</th>
                    <th>TIN</th>
                    <th>Status</th>
                    <th>Payment</th>
                    {isAdmin && <th>Created By</th>}
                    <th>Last Updated</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((app) => (
                    <tr key={app.id}>
                      <td className="fw-semibold text-nowrap">
                        <Link to={`${CUR_BASE}/view/${app.id}`}>{app.referenceNo}</Link>
                      </td>
                      <td>{app.applicantDetails?.businessName || '-'}</td>
                      <td>{app.applicantDetails?.brPvNumber || '-'}</td>
                      <td>{app.applicantDetails?.registrationType || '-'}</td>
                      <td>{app.taxBankDetails?.tinNumber || '-'}</td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td>
                        <PaymentBadge status={app.payment?.status} />
                      </td>
                      {isAdmin && <td>{app.createdByName || app.createdBy}</td>}
                      <td className="text-nowrap">{formatDate(app.updatedAt || app.createdAt)}</td>
                      <td className="text-end text-nowrap">
                        <Link
                          to={`${CUR_BASE}/view/${app.id}`}
                          className="btn btn-sm btn-outline-primary me-1"
                        >
                          {isAdmin && app.status === STATUS.PENDING_VERIFICATION ? 'Review' : 'View'}
                        </Link>
                        {canEditForm(app, user) && (
                          <Link
                            to={`${CUR_BASE}/edit/${app.id}`}
                            className="btn btn-sm btn-outline-secondary"
                          >
                            {app.status === STATUS.CORRECTION_REQUIRED ? 'Correct' : 'Edit'}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td colSpan={isAdmin ? 10 : 9} className="text-center text-muted py-4">
                        No CUR applications match your current search or filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <small className="text-muted">{filtered.length} application(s)</small>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </button>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled>
                  {currentPage} / {totalPages}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
