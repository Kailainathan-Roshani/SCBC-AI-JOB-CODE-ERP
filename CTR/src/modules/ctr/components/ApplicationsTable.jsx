import React from 'react';
import { Link } from 'react-router-dom';
import { CTR_SUBMISSION_MODE } from '../constants';
import { formatCurrency, formatDateTime } from '../utils/format';
import { isEditableStatus } from '../utils/workflow';
import { DocumentStatusBadge, PaymentStatusBadge, WorkflowStatusBadge } from './StatusBadge';

export default function ApplicationsTable({
  applications = [],
  role = 'staff',
  basePath = '',
  emptyTitle = 'No CTR applications found',
  emptyHint = 'Create a new Corporate Tax Registration application to begin.',
}) {
  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  if (!applications.length) {
    return (
      <div className="ctr-card-subtle text-center py-5">
        <i className="bi bi-folder2-open fs-1 text-warning opacity-75 d-block mb-2" />
        <div className="fw-bold text-white">{emptyTitle}</div>
        <div className="small mt-1 mb-3" style={{ color: '#9fb2cc' }}>
          {emptyHint}
        </div>
        <Link to={buildPath('/applications/new')} className="btn ctr-btn-gold btn-sm">
          <i className="bi bi-plus-lg me-1" />
          New CTR Application
        </Link>
      </div>
    );
  }

  return (
    <div className="ctr-table-wrap">
      <table className="table ctr-table table-hover align-middle">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Company &amp; Reg No.</th>
            <th>Directors</th>
            <th>Workflow Status</th>
            <th>Document Status</th>
            <th>Fee &amp; Payment</th>
            <th>Corporate TIN</th>
            <th>Last Updated</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => {
            const canEdit = isEditableStatus(app.status, role);
            const directorCount = Array.isArray(app.directors) ? app.directors.length : 0;

            return (
              <tr key={app.id}>
                <td>
                  <div className="fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                    {app.referenceNumber || 'Pending Ref'}
                  </div>
                  {app.submissionMode === CTR_SUBMISSION_MODE.DEV_DUMMY_WITHOUT_DOCUMENTS ? (
                    <span className="badge text-bg-secondary mt-1" style={{ fontSize: '0.65rem' }}>
                      Dev Dummy Test
                    </span>
                  ) : null}
                </td>
                <td>
                  <div className="fw-semibold text-white">{app.company?.name || 'Untitled'}</div>
                  <div className="small" style={{ color: '#9fb2cc' }}>
                    {app.company?.registrationNumber || 'No Reg No.'}
                  </div>
                </td>
                <td>
                  <span className="badge rounded-pill text-bg-dark border border-secondary">
                    {directorCount} {directorCount === 1 ? 'Director' : 'Directors'}
                  </span>
                </td>
                <td>
                  <WorkflowStatusBadge status={app.status} />
                </td>
                <td>
                  <DocumentStatusBadge summary={app.documentSummary} />
                </td>
                <td>
                  <div className="small fw-semibold text-white mb-1">
                    {formatCurrency(app.fees?.totalFee || 0, app.fees?.currency || 'LKR')}
                  </div>
                  <PaymentStatusBadge status={app.payment?.status} />
                </td>
                <td>
                  {app.corporateTin?.tinNumber ? (
                    <span className="fw-bold" style={{ color: '#6ee7b7' }}>
                      {app.corporateTin.tinNumber}
                    </span>
                  ) : (
                    <span className="small" style={{ color: '#8ba0be' }}>
                      Pending
                    </span>
                  )}
                </td>
                <td className="small" style={{ color: '#cbd5e1', whiteSpace: 'nowrap' }}>
                  {formatDateTime(app.updatedAt || app.createdAt)}
                </td>
                <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
                  <div className="d-inline-flex gap-2">
                    <Link
                      to={buildPath(`/applications/${app.id}`)}
                      className="btn btn-sm ctr-btn-outline-gold"
                    >
                      View
                    </Link>
                    {canEdit ? (
                      <Link
                        to={buildPath(`/applications/${app.id}/edit`)}
                        className="btn btn-sm ctr-btn-gold"
                      >
                        Edit
                      </Link>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
