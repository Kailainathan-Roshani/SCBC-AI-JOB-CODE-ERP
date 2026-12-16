import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, FilePlus2 } from 'lucide-react';
import ApplicationFilters from '../components/ApplicationFilters';
import ApplicationsTable from '../components/ApplicationsTable';
import ConfirmActionModal from '../components/ConfirmActionModal';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import { filterApplications, useApplications } from '../hooks/useApplications';
import { useAuth } from '../hooks/useAuth';
import { deleteDraftApplication } from '../services/applicationService';
import { buildCsvContent } from '../utils/formatters';

const PAGE_SIZE = 15;

export default function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { applications, loading, error } = useApplications();

  const [filters, setFilters] = useState({
    search: '',
    category: 'ALL',
    status: searchParams.get('status') || 'ALL',
    dateFrom: '',
    dateTo: '',
  });
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const filtered = useMemo(
    () => filterApplications(applications, filters),
    [applications, filters]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const handleExportCsv = () => {
    const csv = buildCsvContent(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `itfc-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteDraftApplication(deleteTarget.id, currentUser);
      setFeedback({
        type: 'success',
        message: `Draft ${deleteTarget.referenceNumber} deleted successfully.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: err.message || 'Unable to delete Draft application.',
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
          <h2 className="h4 fw-bold mb-1">ITFC Applications Registry</h2>
          <p className="small text-scbc-muted mb-0">
            Search, filter, manage Drafts, and monitor all ITFC applications.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          <Link
            to="/applications/new"
            className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
          >
            <FilePlus2 size={15} />
            <span>New Application</span>
          </Link>
        </div>
      </div>

      {error && <FirebaseNoticeBanner error={error} />}

      {feedback && (
        <div
          className={`scbc-notice ${
            feedback.type === 'success'
              ? 'scbc-notice-success'
              : 'scbc-notice-danger'
          } mb-3`}
          role="alert"
        >
          {feedback.message}
        </div>
      )}

      <div className="scbc-panel">
        <div className="scbc-panel-body border-bottom border-secondary">
          <ApplicationFilters
            filters={filters}
            onChange={setFilters}
            onReset={() =>
              setFilters({
                search: '',
                category: 'ALL',
                status: 'ALL',
                dateFrom: '',
                dateTo: '',
              })
            }
          />
        </div>

        <ApplicationsTable
          applications={paginated}
          loading={loading}
          onRequestDelete={setDeleteTarget}
        />

        {filtered.length > PAGE_SIZE && (
          <div className="scbc-panel-header border-top border-secondary border-bottom-0">
            <span className="small text-scbc-muted">
              Page {page} of {totalPages} ({filtered.length} records)
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Draft Application"
        message={
          deleteTarget
            ? `Permanently delete Draft ${deleteTarget.referenceNumber} (${deleteTarget.fullName})? Only Draft applications may be deleted.`
            : ''
        }
        confirmLabel="Delete Draft"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
