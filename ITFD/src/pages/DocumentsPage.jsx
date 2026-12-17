import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Files, Search } from 'lucide-react';
import DocumentPreviewModal from '../components/DocumentPreviewModal';
import { ApplicationStatusBadge } from '../components/StatusBadge';
import {
  DOCUMENT_AVAILABILITY,
  ITFD_DOCUMENT_CATEGORIES,
} from '../constants/documents';
import { resolveModulePath } from '../constants/navigation';
import { isStorageAvailable } from '../firebase';
import { useItfdApplications } from '../hooks/useItfdApplications';
import { getAuthorizedDocumentDownloadUrl } from '../services/storageService';
import { formatFileSize } from '../utils/formatters';

export default function DocumentsPage({ basePath = '' }) {
  const { applications, loading, error } = useItfdApplications();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [previewState, setPreviewState] = useState({
    open: false,
    file: null,
    url: null,
    loading: false,
    error: null,
  });

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = [];

    for (const app of applications) {
      if (term) {
        const hay = [
          app.referenceNumber,
          app.directorFullName,
          app.companyName,
          app.pvRegistrationNumber,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(term)) continue;
      }

      for (const cat of ITFD_DOCUMENT_CATEGORIES) {
        if (categoryFilter && cat.key !== categoryFilter) continue;
        const entry = app.documents?.[cat.key] || {
          availabilityStatus: DOCUMENT_AVAILABILITY.PENDING,
          referenceNote: '',
          file: null,
        };

        list.push({
          rowKey: `${app.id}_${cat.key}`,
          applicationId: app.id,
          referenceNumber: app.referenceNumber,
          directorFullName: app.directorFullName,
          status: app.status,
          categoryLabel: cat.label,
          availabilityStatus: entry.availabilityStatus,
          referenceNote: entry.referenceNote,
          file: entry.file,
        });
      }
    }
    return list;
  }, [applications, search, categoryFilter]);

  async function handlePreview(fileMeta) {
    if (!fileMeta?.storagePath) return;
    setPreviewState({
      open: true,
      file: fileMeta,
      url: null,
      loading: true,
      error: null,
    });
    try {
      const url = await getAuthorizedDocumentDownloadUrl(fileMeta.storagePath);
      setPreviewState((prev) => ({ ...prev, url, loading: false }));
    } catch (err) {
      setPreviewState((prev) => ({
        ...prev,
        loading: false,
        error: err.message,
      }));
    }
  }

  return (
    <div className="itfd-card">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <Files size={18} className="text-warning" />
          <span>Document Management</span>
        </h3>
        <span className="small itfd-text-secondary">
          Mode:{' '}
          <strong className="text-white">
            {isStorageAvailable
              ? 'Firebase Storage Uploads Enabled'
              : 'Checklist Mode (Storage Disabled)'}
          </strong>
        </span>
      </div>

      <div className="p-3">
        <div className="row g-2 mb-3">
          <div className="col-12 col-md-6">
            <div className="input-group input-group-sm">
              <span
                className="input-group-text"
                style={{
                  backgroundColor: '#0d1422',
                  borderColor: 'rgba(148, 163, 184, 0.28)',
                  color: '#94a3b8',
                }}
              >
                <Search size={14} />
              </span>
              <input
                type="search"
                className="form-control itfd-input"
                placeholder="Filter by Reference, Director Name, Company, or PV No..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-md-4">
            <select
              className="form-select form-select-sm itfd-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Document Categories</option>
              {ITFD_DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border text-warning mb-2" role="status" />
            <div className="small itfd-text-secondary">
              Loading supporting document records...
            </div>
          </div>
        )}

        {error && (
          <div className="itfd-notice itfd-notice-red" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && !rows.length && (
          <div className="itfd-panel p-4 text-center itfd-text-secondary small">
            No supporting document records match your current filter.
          </div>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="itfd-table-wrap">
            <table className="itfd-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Director</th>
                  <th>Application Status</th>
                  <th>Document Category</th>
                  <th>Checklist Status</th>
                  <th>Reference Note</th>
                  <th>File</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.rowKey}>
                    <td className="itfd-mono text-warning small">
                      <Link
                        to={resolveModulePath(
                          basePath,
                          `applications/${r.applicationId}`
                        )}
                        className="text-warning text-decoration-none"
                      >
                        {r.referenceNumber}
                      </Link>
                    </td>
                    <td className="small">{r.directorFullName}</td>
                    <td>
                      <ApplicationStatusBadge status={r.status} />
                    </td>
                    <td className="small fw-medium">{r.categoryLabel}</td>
                    <td>
                      <span
                        className={`itfd-badge ${
                          r.availabilityStatus ===
                          DOCUMENT_AVAILABILITY.AVAILABLE
                            ? 'itfd-badge-completed'
                            : r.availabilityStatus ===
                              DOCUMENT_AVAILABILITY.NOT_APPLICABLE
                            ? 'itfd-badge-draft'
                            : 'itfd-badge-pending'
                        }`}
                      >
                        {r.availabilityStatus}
                      </span>
                    </td>
                    <td className="small itfd-text-secondary">
                      {r.referenceNote || '—'}
                    </td>
                    <td className="small">
                      {r.file?.storagePath ? (
                        <span>
                          {r.file.fileName} ({formatFileSize(r.file.fileSize)})
                        </span>
                      ) : (
                        <span className="itfd-text-secondary">—</span>
                      )}
                    </td>
                    <td className="text-end text-nowrap">
                      <div className="d-inline-flex gap-1">
                        {r.file?.storagePath && isStorageAvailable && (
                          <button
                            type="button"
                            className="btn btn-sm btn-itfd-cyan py-1 px-2"
                            title="Preview Uploaded File"
                            onClick={() => handlePreview(r.file)}
                          >
                            <Eye size={14} />
                          </button>
                        )}
                        <Link
                          to={resolveModulePath(
                            basePath,
                            `applications/${r.applicationId}`
                          )}
                          className="btn btn-sm btn-itfd-ghost py-1 px-2"
                        >
                          Open
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DocumentPreviewModal
        open={previewState.open}
        file={previewState.file}
        previewUrl={previewState.url}
        loading={previewState.loading}
        error={previewState.error}
        onClose={() =>
          setPreviewState({
            open: false,
            file: null,
            url: null,
            loading: false,
            error: null,
          })
        }
      />
    </div>
  );
}
