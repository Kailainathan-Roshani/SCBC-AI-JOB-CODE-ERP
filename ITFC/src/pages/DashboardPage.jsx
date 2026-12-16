import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, FilePlus2, ArrowRight, RefreshCw } from 'lucide-react';
import ApplicationFilters from '../components/ApplicationFilters';
import ApplicationsTable from '../components/ApplicationsTable';
import ConfirmActionModal from '../components/ConfirmActionModal';
import DashboardCharts from '../components/DashboardCharts';
import DashboardStatsGrid from '../components/DashboardStatsGrid';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import { useActivityFeed } from '../hooks/useActivityFeed';
import { filterApplications, useApplications } from '../hooks/useApplications';
import { useAuth } from '../hooks/useAuth';
import { deleteDraftApplication } from '../services/applicationService';
import { formatDateTime } from '../utils/formatters';

const DEFAULT_FILTERS = {
  search: '',
  category: 'ALL',
  status: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const { applications, stats, loading, error, reload } = useApplications();
  const {
    activities,
    loading: activityLoading,
    error: activityError,
  } = useActivityFeed(12);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  const filteredApplications = useMemo(
    () => filterApplications(applications, filters),
    [applications, filters]
  );

  const recentApplications = useMemo(
    () => filteredApplications.slice(0, 10),
    [filteredApplications]
  );

  const handleStatSelect = (statusFilter) => {
    setFilters((prev) => ({
      ...prev,
      status: statusFilter,
    }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionFeedback(null);
    try {
      await deleteDraftApplication(deleteTarget.id, currentUser);
      setActionFeedback({
        type: 'success',
        message: `Deleted Draft application ${deleteTarget.referenceNumber}.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setActionFeedback({
        type: 'danger',
        message: err.message || 'Failed to delete Draft application.',
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1">ITFC Operations Dashboard</h2>
          <p className="small text-scbc-muted mb-0">
            Live overview of Income Tax File Creation applications, review queue,
            and RAMIS tracking in <code>scbc-itfc</code>.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
            onClick={reload}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <Link
            to="/applications/new"
            className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
          >
            <FilePlus2 size={15} />
            <span>Create New Application</span>
          </Link>
        </div>
      </div>

      {error && <FirebaseNoticeBanner error={error} />}

      {actionFeedback && (
        <div
          className={`scbc-notice ${
            actionFeedback.type === 'success'
              ? 'scbc-notice-success'
              : 'scbc-notice-danger'
          } mb-3`}
          role="alert"
        >
          {actionFeedback.message}
        </div>
      )}

      <DashboardStatsGrid
        stats={stats}
        loading={loading}
        activeStatus={filters.status}
        onSelectStatus={handleStatSelect}
      />

      <DashboardCharts applications={applications} loading={loading} />

      <div className="row g-3">
        <div className="col-xl-8">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <div>
                <h3 className="h6 mb-0 fw-bold">Recent Applications</h3>
                <div className="small text-scbc-muted">
                  Showing {recentApplications.length} of{' '}
                  {filteredApplications.length} matching applications
                </div>
              </div>
              <Link
                to="/applications"
                className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="scbc-panel-body border-bottom border-secondary">
              <ApplicationFilters
                filters={filters}
                onChange={setFilters}
                onReset={() => setFilters(DEFAULT_FILTERS)}
              />
            </div>

            <ApplicationsTable
              applications={recentApplications}
              loading={loading}
              emptyMessage="No Firestore applications found for the selected filters."
              onRequestDelete={setDeleteTarget}
            />
          </div>
        </div>

        <div className="col-xl-4">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <div className="d-flex align-items-center gap-2">
                <Activity size={17} className="text-scbc-cyan" />
                <h3 className="h6 mb-0 fw-bold">Recent Activity</h3>
              </div>
              <Link to="/activity" className="small text-scbc-cyan">
                Full Log
              </Link>
            </div>

            <div className="scbc-panel-body">
              {activityError && (
                <div className="small text-warning mb-2">
                  {activityError.message}
                </div>
              )}

              {activityLoading ? (
                <div className="small text-scbc-muted">
                  Loading activity feed...
                </div>
              ) : activities.length === 0 ? (
                <div className="small text-scbc-muted">
                  No activity entries found in <code>itfc_activity</code>.
                </div>
              ) : (
                <div className="scbc-timeline">
                  {activities.map((item) => (
                    <div key={item.id} className="scbc-timeline-item">
                      <span className="scbc-timeline-dot" />
                      <div className="small fw-medium">
                        {item.summary || item.action}
                      </div>
                      <div className="small text-scbc-muted mt-1">
                        {item.applicationId ? (
                          <Link
                            to={`/applications/${item.applicationId}`}
                            className="font-mono text-scbc-cyan me-2"
                          >
                            {item.referenceNumber || item.applicationId}
                          </Link>
                        ) : null}
                        <span>
                          {item.performedBy?.displayName || 'System'} ·{' '}
                          {formatDateTime(item.createdAt || item.clientTimestamp)}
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

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Draft Application"
        message={
          deleteTarget
            ? `Permanently delete Draft application ${deleteTarget.referenceNumber} (${deleteTarget.fullName}) and release its registry key?`
            : ''
        }
        confirmLabel="Delete Draft"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
