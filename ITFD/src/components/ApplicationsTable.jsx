import React from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  Eye,
  FilePlus2,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import { formatDateTime, getIdentificationDisplay } from '../utils/formatters';
import {
  canUserDeleteDraft,
  canUserEditApplication,
  canUserPerformAdminReview,
} from '../utils/workflow';
import { ApplicationStatusBadge, PaymentStatusBadge } from './StatusBadge';

export default function ApplicationsTable({
  applications = [],
  loading = false,
  error = null,
  basePath = '',
  emptyTitle = 'No ITFD applications found',
  emptyDescription = 'Create a new ITFD application or adjust your active search filters.',
  onRequestDeleteDraft,
  onQuickSubmitDraft,
  showExtraActions = true,
}) {
  const { user, isSharedTesting, isFirebaseConfigured } = useAuth();

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-warning mb-2" role="status" />
        <div className="itfd-text-secondary small">
          Loading ITFD applications from Firestore...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="itfd-notice itfd-notice-red my-2" role="alert">
        <div>
          <div className="fw-bold">Unable to Load Applications</div>
          <div className="small mt-1">{error}</div>
        </div>
      </div>
    );
  }

  if (!applications.length) {
    return (
      <div className="text-center py-5 px-3 itfd-panel">
        <div className="fw-semibold text-white mb-1">{emptyTitle}</div>
        <div className="itfd-text-secondary small mb-3">
          {isFirebaseConfigured
            ? emptyDescription
            : 'Configure Firebase environment variables to connect to live Firestore records.'}
        </div>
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
    );
  }

  return (
    <div className="itfd-table-wrap">
      <table className="itfd-table">
        <thead>
          <tr>
            <th>Reference Number</th>
            <th>Director Name</th>
            <th>NIC / Passport Number</th>
            <th>Personal TIN</th>
            <th>Company Name</th>
            <th>PV Registration Number</th>
            <th>Assessment Year</th>
            <th>Payment Status</th>
            <th>Application Status</th>
            <th>Last Updated</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => {
            const canEdit = canUserEditApplication(app, user, isSharedTesting);
            const canDelete = canUserDeleteDraft(app, user, isSharedTesting);
            const canReview =
              app.status === APPLICATION_STATUS.PENDING_VERIFICATION &&
              canUserPerformAdminReview(user, isSharedTesting);

            return (
              <tr key={app.id}>
                <td className="itfd-mono fw-semibold text-warning text-nowrap">
                  <Link
                    to={resolveModulePath(basePath, `applications/${app.id}`)}
                    className="text-warning text-decoration-none"
                  >
                    {app.referenceNumber || app.id}
                  </Link>
                </td>
                <td className="fw-medium">{app.directorFullName || '—'}</td>
                <td className="itfd-mono small text-nowrap">
                  {getIdentificationDisplay(app)}
                </td>
                <td className="itfd-mono small">{app.personalTin || '—'}</td>
                <td>{app.companyName || '—'}</td>
                <td className="itfd-mono small text-nowrap">
                  {app.pvRegistrationNumber || '—'}
                </td>
                <td className="text-nowrap">{app.assessmentYear || '—'}</td>
                <td>
                  <PaymentStatusBadge status={app.paymentStatus} />
                </td>
                <td>
                  <ApplicationStatusBadge status={app.status} />
                </td>
                <td className="itfd-text-secondary small text-nowrap">
                  {formatDateTime(app.updatedAt || app.createdAt)}
                </td>
                <td className="text-end text-nowrap">
                  <div className="d-inline-flex align-items-center gap-1">
                    <Link
                      to={resolveModulePath(basePath, `applications/${app.id}`)}
                      className="btn btn-sm btn-itfd-cyan py-1 px-2"
                      title="View Application Details"
                    >
                      <Eye size={14} />
                    </Link>

                    {showExtraActions && canEdit && (
                      <Link
                        to={resolveModulePath(
                          basePath,
                          `applications/${app.id}/edit`
                        )}
                        className="btn btn-sm btn-itfd-gold py-1 px-2"
                        title={
                          app.status === APPLICATION_STATUS.CORRECTION_REQUIRED
                            ? 'Edit & Resubmit Correction'
                            : 'Edit Draft'
                        }
                      >
                        <Edit3 size={14} />
                      </Link>
                    )}

                    {showExtraActions &&
                      app.status === APPLICATION_STATUS.DRAFT &&
                      canEdit &&
                      typeof onQuickSubmitDraft === 'function' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-itfd-emerald py-1 px-2"
                          title="Submit Draft for Verification"
                          onClick={() => onQuickSubmitDraft(app)}
                        >
                          <Send size={14} />
                        </button>
                      )}

                    {showExtraActions && canReview && (
                      <Link
                        to={resolveModulePath(basePath, `applications/${app.id}`)}
                        className="btn btn-sm btn-itfd-emerald py-1 px-2"
                        title="Review & Verify Application"
                      >
                        <ShieldCheck size={14} />
                      </Link>
                    )}

                    {showExtraActions &&
                      canDelete &&
                      typeof onRequestDeleteDraft === 'function' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-itfd-danger py-1 px-2"
                          title="Delete Draft"
                          onClick={() => onRequestDeleteDraft(app)}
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
