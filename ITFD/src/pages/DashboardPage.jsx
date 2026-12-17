import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2, LayoutDashboard } from 'lucide-react';
import ApplicationFilters, {
  filterItfdApplications,
} from '../components/ApplicationFilters';
import ApplicationsTable from '../components/ApplicationsTable';
import ConfirmModal from '../components/ConfirmModal';
import KpiCards from '../components/KpiCards';
import { resolveModulePath } from '../constants/navigation';
import { ASSESSMENT_YEAR_OPTIONS } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import { useItfdApplications } from '../hooks/useItfdApplications';
import { deleteDraftApplication } from '../services/itfdService';

export default function DashboardPage({ basePath = '' }) {
  const navigate = useNavigate();
  const { user, isFirebaseConfigured } = useAuth();
  const { applications, loading, error } = useItfdApplications();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [actionError, setActionError] = useState(null);

  const availableYears = useMemo(() => {
    const set = new Set(ASSESSMENT_YEAR_OPTIONS);
    applications.forEach((a) => {
      if (a.assessmentYear) set.add(a.assessmentYear);
    });
    return Array.from(set);
  }, [applications]);

  const filteredApplications = useMemo(
    () =>
      filterItfdApplications(applications, {
        search,
        status: statusFilter,
        assessmentYear: yearFilter,
      }),
    [applications, search, statusFilter, yearFilter]
  );

  async function handleConfirmDeleteDraft() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    setActionMsg(null);
    try {
      await deleteDraftApplication({
        applicationId: deleteTarget.id,
        user,
      });
      setActionMsg(
        `Draft ${deleteTarget.referenceNumber} deleted and registry key released.`
      );
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function handleQuickSubmitDraft(app) {
    navigate(resolveModulePath(basePath, `applications/${app.id}/edit`), {
      state: { jumpToStep: 5 },
    });
  }

  return (
    <div>
      {actionMsg && (
        <div className="itfd-notice itfd-notice-emerald mb-3" role="status">
          <span>{actionMsg}</span>
        </div>
      )}
      {actionError && (
        <div className="itfd-notice itfd-notice-red mb-3" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      <KpiCards applications={applications} loading={loading} />

      <div className="itfd-card">
        <div className="itfd-card-header">
          <h3 className="itfd-card-title">
            <LayoutDashboard size={18} className="text-warning" />
            <span>Recent ITFD Applications</span>
            <span className="badge bg-secondary bg-opacity-25 text-light ms-1">
              {filteredApplications.length}
            </span>
          </h3>

          {isFirebaseConfigured && (
            <Link
              to={resolveModulePath(basePath, 'applications/new')}
              className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
            >
              <FilePlus2 size={15} />
              <span>New ITFD Application</span>
            </Link>
          )}
        </div>

        <div className="p-3">
          <ApplicationFilters
            search={search}
            onSearchChange={setSearch}
            status={statusFilter}
            onStatusChange={setStatusFilter}
            assessmentYear={yearFilter}
            onAssessmentYearChange={setYearFilter}
            availableYears={availableYears}
            onReset={() => {
              setSearch('');
              setStatusFilter('');
              setYearFilter('');
            }}
          />

          <ApplicationsTable
            applications={filteredApplications}
            loading={loading}
            error={error}
            basePath={basePath}
            onRequestDeleteDraft={(app) => setDeleteTarget(app)}
            onQuickSubmitDraft={handleQuickSubmitDraft}
          />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Draft Application"
        variant="danger"
        confirmLabel="Delete Draft"
        loading={deleting}
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete Draft ${deleteTarget.referenceNumber} (${deleteTarget.directorFullName})? Any reserved duplicate registry key will be released.`
            : ''
        }
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteDraft}
      />
    </div>
  );
}
