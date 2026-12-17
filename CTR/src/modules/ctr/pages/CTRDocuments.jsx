import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DocumentStatusBadge, WorkflowStatusBadge } from '../components/StatusBadge';
import { CTR_DOCUMENT_CHECKLIST, CTR_DOCUMENT_STATUS } from '../constants';
import { useCTRApplications } from '../hooks/useCTRApplications';
import { getPersistenceMode } from '../services/ctrRepository';

export default function CTRDocuments({ basePath = '' }) {
  const { applications, loading } = useCTRApplications();
  const [filter, setFilter] = useState('pending');
  const persistence = getPersistenceMode();

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      const status = app.documentSummary?.status || CTR_DOCUMENT_STATUS.PENDING;
      if (filter === 'pending') return status !== CTR_DOCUMENT_STATUS.COMPLETE;
      if (filter === 'complete') return status === CTR_DOCUMENT_STATUS.COMPLETE;
      return true;
    });
  }, [applications, filter]);

  const missingSummary = useMemo(() => {
    const map = {};
    CTR_DOCUMENT_CHECKLIST.filter((i) => i.required).forEach((item) => {
      map[item.key] = { ...item, missingCount: 0 };
    });
    applications.forEach((app) => {
      const missingKeys = app.documentSummary?.missingKeys || [];
      missingKeys.forEach((key) => {
        if (map[key]) map[key].missingCount += 1;
      });
    });
    return Object.values(map);
  }, [applications]);

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">Document Readiness Tracker</h2>
          <p className="ctr-page-subtitle">
            Monitor Document Pending items independently from workflow stage.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className={`btn btn-sm ${filter === 'pending' ? 'ctr-btn-gold' : 'ctr-btn-navy'}`}
            onClick={() => setFilter('pending')}
          >
            Document Pending
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'complete' ? 'ctr-btn-gold' : 'ctr-btn-navy'}`}
            onClick={() => setFilter('complete')}
          >
            Complete
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'all' ? 'ctr-btn-gold' : 'ctr-btn-navy'}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
        </div>
      </header>

      {!persistence.storageAvailable ? (
        <div className="alert ctr-alert-navy mb-0 d-flex align-items-start gap-2">
          <i className="bi bi-info-circle-fill text-warning mt-1" />
          <div>
            <div className="fw-semibold">Cloud Document Storage Not Enabled</div>
            <div className="small" style={{ color: '#cbd5e1' }}>
              Uploads are currently disabled until cloud storage is enabled. Missing required
              documents accurately stay in <strong>Document Pending</strong> status.
            </div>
          </div>
        </div>
      ) : null}

      <div className="row g-3">
        {missingSummary.map((item) => (
          <div key={item.key} className="col-md-6 col-xl-3">
            <div className="ctr-kpi-card">
              <div className="ctr-kpi-label">{item.label}</div>
              <div className="ctr-kpi-value ctr-kpi-amber">{item.missingCount}</div>
              <div className="ctr-kpi-hint">cases missing this required document</div>
            </div>
          </div>
        ))}
      </div>

      <section className="ctr-card">
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : !filtered.length ? (
          <div className="text-center py-4 small" style={{ color: '#9fb2cc' }}>
            No applications match the selected document status filter.
          </div>
        ) : (
          <div className="ctr-table-wrap">
            <table className="table ctr-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Company</th>
                  <th>Workflow Status</th>
                  <th>Document Status</th>
                  <th>Uploaded / Required</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
                  <tr key={app.id}>
                    <td className="fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                      {app.referenceNumber}
                    </td>
                    <td className="fw-semibold text-white">{app.company?.name || '—'}</td>
                    <td>
                      <WorkflowStatusBadge status={app.status} />
                    </td>
                    <td>
                      <DocumentStatusBadge summary={app.documentSummary} />
                    </td>
                    <td>
                      {app.documentSummary?.uploadedRequiredCount || 0} /{' '}
                      {app.documentSummary?.requiredCount || 4}
                    </td>
                    <td className="text-end">
                      <Link
                        to={buildPath(`/applications/${app.id}`)}
                        className="btn btn-sm ctr-btn-outline-gold"
                      >
                        Open Case
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
