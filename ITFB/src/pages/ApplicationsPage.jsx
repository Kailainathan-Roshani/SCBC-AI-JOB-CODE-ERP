import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, FileEdit, FilePlus2, Trash2 } from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import ApplicationFilters from '../components/ApplicationFilters.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BUSINESS_CATEGORIES } from '../constants/categories.js';
import { isDeletableStatus, isEditableStatus } from '../constants/workflow.js';
import { filterApplications } from '../utils/normalize.js';
import { formatDateTime } from '../utils/dateUtils.js';
import { deleteDraftApplication } from '../services/applicationService.js';
import { formatFirebaseError } from '../firebase.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

const DEFAULT_FILTERS = {
  search: '',
  status: 'ALL',
  category: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export default function ApplicationsPage({
  applications,
  metrics,
  loading,
  error,
  isPermissionDenied,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const availableCategories = useMemo(() => {
    const set = new Set(BUSINESS_CATEGORIES);
    applications.forEach((app) => {
      set.add(app.businessCategory || 'Uncategorized');
    });
    return Array.from(set);
  }, [applications]);

  const filteredApplications = useMemo(
    () => filterApplications(applications, filters),
    [applications, filters]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDraftApplication(deleteTarget.id, user);
      showSuccess(
        `Draft ${deleteTarget.referenceNumber} deleted.`,
        'Draft Deleted'
      );
      setDeleteTarget(null);
    } catch (err) {
      showError(formatFirebaseError(err), 'Delete Failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      title="ITFB Applications Registry"
      subtitle="Search, filter, inspect, and manage all ITFB applications"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={error}
        isPermissionDenied={isPermissionDenied}
      />

      <div className="mb-3">
        <ApplicationFilters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
          categories={availableCategories}
        />
      </div>

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div>
            <h6 className="mb-0 fw-semibold">All ITFB Applications</h6>
            <div className="small text-muted">
              {filteredApplications.length} matching application(s)
            </div>
          </div>
          <Link
            to="/applications/new"
            className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
          >
            <FilePlus2 size={14} />
            New Application
          </Link>
        </div>

        {loading ? (
          <div className="p-4 small text-muted">Loading applications...</div>
        ) : filteredApplications.length === 0 ? (
          <EmptyState
            title="No matching applications"
            description="Adjust your filters or start a new ITFB application."
            action={
              <Link to="/applications/new" className="btn btn-sm btn-scbc-cyan">
                New Application
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table table-hover">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Owner</th>
                  <th>NIC</th>
                  <th>Business</th>
                  <th>DS Reg No</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <Link to={`/applications/${app.id}`} className="scbc-ref-code">
                        {app.referenceNumber}
                      </Link>
                    </td>
                    <td className="fw-medium">{app.ownerFullName || '—'}</td>
                    <td className="small text-muted">{app.ownerNic || '—'}</td>
                    <td className="fw-medium">{app.businessName || '—'}</td>
                    <td className="small text-muted">
                      {app.dsRegistrationNumber || '—'}
                    </td>
                    <td className="small">{app.businessCategory || '—'}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="small text-muted">
                      {formatDateTime(app.updatedAt || app.createdAt)}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex align-items-center gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-scbc-outline"
                          onClick={() => navigate(`/applications/${app.id}`)}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        {isEditableStatus(app.status) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-scbc-outline"
                            onClick={() => navigate(`/applications/${app.id}/edit`)}
                            title="Edit Application"
                          >
                            <FileEdit size={14} />
                          </button>
                        )}
                        {isDeletableStatus(app.status) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget(app)}
                            title="Delete Draft"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Draft Application"
        message={
          deleteTarget
            ? `Confirm permanent deletion of Draft ${deleteTarget.referenceNumber}?`
            : ''
        }
        confirmLabel="Delete Draft"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  );
}
