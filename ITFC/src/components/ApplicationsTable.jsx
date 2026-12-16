import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Edit3, Trash2, ClipboardCheck } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  isDeletableApplicationStatus,
  isEditableApplicationStatus,
} from '../constants/statuses';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function ApplicationsTable({
  applications = [],
  loading = false,
  emptyMessage = 'No ITFC applications match the current view.',
  onRequestDelete,
}) {
  if (loading) {
    return (
      <div className="p-4 text-center text-scbc-muted">
        Loading ITFC applications from Firestore...
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="p-4 text-center text-scbc-muted">{emptyMessage}</div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover scbc-table">
        <thead>
          <tr>
            <th>Reference No.</th>
            <th>Client &amp; NIC</th>
            <th>Taxpayer Category</th>
            <th>Assessment Year</th>
            <th>Payment</th>
            <th>Status</th>
            <th>Updated</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => {
            const canEdit = isEditableApplicationStatus(app.status);
            const canDelete = isDeletableApplicationStatus(app.status);
            const canReview =
              app.status === APPLICATION_STATUSES.PENDING_VERIFICATION ||
              app.status === APPLICATION_STATUSES.READY_FOR_RAMIS ||
              app.status === APPLICATION_STATUSES.SUBMITTED_TO_RAMIS;

            return (
              <tr key={app.id}>
                <td>
                  <Link
                    to={`/applications/${app.id}`}
                    className="fw-semibold font-mono text-scbc-cyan"
                  >
                    {app.referenceNumber || app.id}
                  </Link>
                  {app.ramisTracking?.ramisReferenceNumber && (
                    <div className="small text-scbc-muted font-mono">
                      RAMIS: {app.ramisTracking.ramisReferenceNumber}
                    </div>
                  )}
                </td>
                <td>
                  <div className="fw-medium">{app.fullName || 'Unnamed Client'}</div>
                  <div className="small text-scbc-muted font-mono">
                    {app.nic || 'No NIC'} {app.phone ? `· ${app.phone}` : ''}
                  </div>
                </td>
                <td>{app.taxpayerCategory || '—'}</td>
                <td className="font-mono">{app.assessmentYear || '—'}</td>
                <td>
                  <div className="small fw-medium">
                    {app.payment?.paymentStatus || 'Unpaid'}
                  </div>
                  <div className="small text-scbc-muted font-mono">
                    {app.payment?.feeAmount !== '' &&
                    app.payment?.feeAmount !== undefined
                      ? formatCurrency(app.payment.feeAmount)
                      : '—'}
                  </div>
                </td>
                <td>
                  <StatusBadge status={app.status} />
                </td>
                <td className="small text-scbc-muted">
                  {formatDateTime(app.updatedAt || app.createdAt)}
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <Link
                      to={`/applications/${app.id}`}
                      className="btn btn-sm btn-scbc-outline"
                      title="View Application Details"
                    >
                      <Eye size={14} />
                    </Link>

                    {canEdit && (
                      <Link
                        to={`/applications/${app.id}/edit`}
                        className="btn btn-sm btn-scbc-cyan"
                        title={
                          app.status === APPLICATION_STATUSES.CORRECTION_REQUIRED
                            ? 'Fix & Resubmit'
                            : 'Edit Draft'
                        }
                      >
                        <Edit3 size={14} />
                      </Link>
                    )}

                    {canReview && (
                      <Link
                        to={`/review/${app.id}`}
                        className="btn btn-sm btn-scbc-outline"
                        title="Open in Admin Review / RAMIS"
                      >
                        <ClipboardCheck size={14} />
                      </Link>
                    )}

                    {canDelete && onRequestDelete && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        title="Delete Draft Application"
                        onClick={() => onRequestDelete(app)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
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
