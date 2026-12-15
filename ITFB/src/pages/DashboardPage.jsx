import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  FilePlus2,
  Files,
  FileSpreadsheet,
  Send,
  Trash2,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import KpiCard from '../components/KpiCard.jsx';
import ApplicationFilters from '../components/ApplicationFilters.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ITFB_STATUS } from '../constants/statuses.js';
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

export default function DashboardPage({
  applications,
  metrics,
  loading,
  error,
  isPermissionDenied,
  activities,
  activityLoading,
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
      if (app.businessCategory) {
        set.add(app.businessCategory);
      } else {
        set.add('Uncategorized');
      }
    });
    return Array.from(set);
  }, [applications]);

  const filteredApplications = useMemo(
    () => filterApplications(applications, filters),
    [applications, filters]
  );

  const toggleStatusFilter = (statusValue) => {
    setFilters((prev) => ({
      ...prev,
      status: prev.status === statusValue ? 'ALL' : statusValue,
    }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDraftApplication(deleteTarget.id, user);
      showSuccess(
        `Draft application ${deleteTarget.referenceNumber} was deleted.`,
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
      title="ITFB Module Dashboard"
      subtitle="Income Tax File Registration (Business)"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={error}
        isPermissionDenied={isPermissionDenied}
      />

      {/* KPI Metrics Row */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Total Applications"
            value={loading ? 'â€”' : metrics.total}
            icon={Files}
            accentColor="#F8FAFC"
            softBg="rgba(148, 163, 184, 0.16)"
            active={filters.status === 'ALL'}
            onClick={() => setFilters((prev) => ({ ...prev, status: 'ALL' }))}
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Draft Applications"
            value={loading ? 'â€”' : metrics.draft}
            icon={FileEdit}
            accentColor="#CBD5E1"
            softBg="rgba(148, 163, 184, 0.14)"
            active={filters.status === ITFB_STATUS.DRAFT}
            onClick={() => toggleStatusFilter(ITFB_STATUS.DRAFT)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Pending Verification"
            value={loading ? 'â€”' : metrics.pendingVerification}
            icon={Clock}
            accentColor="#22D3EE"
            softBg="rgba(34, 211, 238, 0.14)"
            active={filters.status === ITFB_STATUS.PENDING_VERIFICATION}
            onClick={() => toggleStatusFilter(ITFB_STATUS.PENDING_VERIFICATION)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Correction Required"
            value={loading ? 'â€”' : metrics.correctionRequired}
            icon={AlertCircle}
            accentColor="#EAB308"
            softBg="rgba(234, 179, 8, 0.15)"
            active={filters.status === ITFB_STATUS.CORRECTION_REQUIRED}
            onClick={() => toggleStatusFilter(ITFB_STATUS.CORRECTION_REQUIRED)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Ready for RAMIS"
            value={loading ? 'â€”' : metrics.readyForRamis}
            icon={FileSpreadsheet}
            accentColor="#38BDF8"
            softBg="rgba(56, 189, 248, 0.14)"
            active={filters.status === ITFB_STATUS.READY_FOR_RAMIS}
            onClick={() => toggleStatusFilter(ITFB_STATUS.READY_FOR_RAMIS)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <KpiCard
            label="Submitted to RAMIS"
            value={loading ? 'â€”' : metrics.submittedToRamis}
            icon={Send}
            accentColor="#A78BFA"
            softBg="rgba(167, 139, 250, 0.14)"
            active={filters.status === ITFB_STATUS.SUBMITTED_TO_RAMIS}
            onClick={() => toggleStatusFilter(ITFB_STATUS.SUBMITTED_TO_RAMIS)}
          />
        </div>
        <div className="col-12 col-md-4 col-xl">
          <KpiCard
            label="Completed"
            value={loading ? 'â€”' : metrics.completed}
            icon={CheckCircle2}
            accentColor="#10B981"
            softBg="rgba(16, 185, 129, 0.14)"
            active={filters.status === ITFB_STATUS.COMPLETED}
            onClick={() => toggleStatusFilter(ITFB_STATUS.COMPLETED)}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4">
        <ApplicationFilters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
          categories={availableCategories}
        />
      </div>

      {/* Main Content Split: Recent Applications + Activity Overview */}
      <div className="row g-4">
        <div className="col-12 col-xxl-12">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <div>
                <h6 className="mb-0 fw-semibold">Recent ITFB Applications</h6>
                <div className="small text-muted">
                  Showing {Math.min(filteredApplications.length, 15)} of{' '}
                  {filteredApplications.length} matching record(s)
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <Link to="/applications" className="btn btn-sm btn-scbc-outline">
                  View All
                </Link>
                <Link
                  to="/applications/new"
                  className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
                >
                  <FilePlus2 size={14} />
                  New Application
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="p-4 text-muted small">
                Syncing live applications from Firestore...
              </div>
            ) : filteredApplications.length === 0 ? (
              <EmptyState
                title="No ITFB applications found"
                description={
                  applications.length === 0
                    ? 'No records exist in itfb_applications yet, or Firebase access is pending configuration/authentication.'
                    : 'No applications match your current search or filter criteria.'
                }
                action={
                  <Link to="/applications/new" className="btn btn-sm btn-scbc-cyan">
                    Create New Application
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="table scbc-table table-hover">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Owner & NIC</th>
                      <th>Business & DS Reg</th>
                      <th>Status</th>
                      <th>Updated</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.slice(0, 15).map((app) => (
                      <tr key={app.id}>
                        <td>
                          <Link
                            to={`/applications/${app.id}`}
                            className="scbc-ref-code"
                          >
                            {app.referenceNumber}
                          </Link>
                        </td>
                        <td>
                          <div className="fw-semibold">
                            {app.ownerFullName || 'Unnamed Owner'}
                          </div>
                          <div className="small text-muted">
                            {app.ownerNic || 'NIC pending'}
                          </div>
                        </td>
                        <td>
                          <div className="fw-medium">
                            {app.businessName || 'Business pending'}
                          </div>
                          <div className="small text-muted">
                            {app.dsRegistrationNumber
                              ? `DS: ${app.dsRegistrationNumber}`
                              : 'DS Reg pending'}
                            {app.businessCategory ? ` · ${app.businessCategory}` : ''}
                          </div>
                        </td>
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
                              title="View application details"
                              onClick={() => navigate(`/applications/${app.id}`)}
                            >
                              <Eye size={14} />
                            </button>
                            {isEditableStatus(app.status) && (
                              <button
                                type="button"
                                className="btn btn-sm btn-scbc-outline"
                                title="Edit application"
                                onClick={() =>
                                  navigate(`/applications/${app.id}/edit`)
                                }
                              >
                                <FileEdit size={14} />
                              </button>
                            )}
                            {isDeletableStatus(app.status) && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                title="Delete draft"
                                onClick={() => setDeleteTarget(app)}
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
        </div>

        {/* Activity Overview */}
        <div className="col-12 d-none">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <div className="d-flex align-items-center gap-2">
                <Activity size={17} className="text-info" />
                <h6 className="mb-0 fw-semibold">Activity Overview</h6>
              </div>
              <Link to="/activity" className="small">
                Full Log
              </Link>
            </div>
            <div className="scbc-panel-body">
              {activityLoading ? (
                <div className="small text-muted">Loading activity feed...</div>
              ) : activities.length === 0 ? (
                <div className="small text-muted">
                  No recent events recorded in <code>itfb_activity</code>.
                </div>
              ) : (
                <div className="scbc-timeline">
                  {activities.slice(0, 8).map((item) => (
                    <div key={item.id} className="scbc-timeline-item">
                      <span className="scbc-timeline-dot" />
                      <div className="small fw-semibold">
                        {item.summary || item.action}
                      </div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                        {item.referenceNumber && item.applicationId && (
                          <Link
                            to={`/applications/${item.applicationId}`}
                            className="small"
                          >
                            {item.referenceNumber}
                          </Link>
                        )}
                        <span className="small text-muted">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Draft Application"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete Draft ${deleteTarget.referenceNumber} (${deleteTarget.businessName || deleteTarget.ownerFullName || 'Untitled'})?`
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



