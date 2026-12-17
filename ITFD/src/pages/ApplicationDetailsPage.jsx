import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  FolderOpen,
  History,
  Trash2,
  User,
} from 'lucide-react';
import AdminReviewPanel from '../components/AdminReviewPanel';
import ConfirmModal from '../components/ConfirmModal';
import DocumentPreviewModal from '../components/DocumentPreviewModal';
import HistoryTimeline from '../components/HistoryTimeline';
import PaymentPanel from '../components/PaymentPanel';
import RamisTrackingPanel from '../components/RamisTrackingPanel';
import { ApplicationStatusBadge } from '../components/StatusBadge';
import { ITFD_DOCUMENT_CATEGORIES } from '../constants/documents';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS, IDENTIFICATION_TYPE } from '../constants/statuses';
import { isStorageAvailable } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { useItfdActivity } from '../hooks/useItfdActivity';
import { useItfdApplication } from '../hooks/useItfdApplication';
import { deleteDraftApplication } from '../services/itfdService';
import { getAuthorizedDocumentDownloadUrl } from '../services/storageService';
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatLkr,
  getSafeActorLabel,
} from '../utils/formatters';
import {
  canUserDeleteDraft,
  canUserEditApplication,
} from '../utils/workflow';

export default function ApplicationDetailsPage({ basePath = '' }) {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isSharedTesting } = useAuth();

  const { application, loading, error } = useItfdApplication(id);
  const {
    activities,
    loading: activityLoading,
    error: activityError,
  } = useItfdActivity({ applicationId: id, maxItems: 100 });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState(null);
  const [previewState, setPreviewState] = useState({
    open: false,
    file: null,
    url: null,
    loading: false,
    error: null,
  });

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

  async function handleDeleteDraft() {
    if (!application) return;
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteDraftApplication({ applicationId: application.id, user });
      navigate(resolveModulePath(basePath, 'applications'));
    } catch (err) {
      setDeleteErr(err.message);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="itfd-card p-5 text-center">
        <div className="spinner-border text-warning mb-2" role="status" />
        <div className="small itfd-text-secondary">
          Loading ITFD application details...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="itfd-notice itfd-notice-red" role="alert">
        <span>{error}</span>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="itfd-card p-4">
        <div className="itfd-notice itfd-notice-red mb-3">
          <span>ITFD application record not found.</span>
        </div>
        <Link
          to={resolveModulePath(basePath, 'applications')}
          className="btn btn-sm btn-itfd-ghost"
        >
          Back to Application Management
        </Link>
      </div>
    );
  }

  const canEdit = canUserEditApplication(application, user, isSharedTesting);
  const canDelete = canUserDeleteDraft(application, user, isSharedTesting);

  return (
    <div>
      {location.state?.justSubmitted && (
        <div className="itfd-notice itfd-notice-emerald mb-3" role="status">
          <CheckCircle2 size={18} className="flex-shrink-0 mt-1" />
          <div className="small">
            Application{' '}
            <strong className="itfd-mono">
              {location.state.referenceNumber || application.referenceNumber}
            </strong>{' '}
            has been submitted and is now <strong>Pending Verification</strong>.
          </div>
        </div>
      )}

      {deleteErr && (
        <div className="itfd-notice itfd-notice-red mb-3" role="alert">
          <span>{deleteErr}</span>
        </div>
      )}

      {/* Summary Header Card */}
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Link
              to={resolveModulePath(basePath, 'applications')}
              className="btn btn-sm btn-itfd-ghost py-1 px-2"
              title="Back to Application Management"
            >
              <ArrowLeft size={15} />
            </Link>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="h5 mb-0 fw-bold itfd-mono text-warning">
                  {application.referenceNumber}
                </span>
                <ApplicationStatusBadge status={application.status} />
              </div>
              <div className="small itfd-text-secondary mt-1">
                Created by{' '}
                {getSafeActorLabel(
                  application.createdByName || application.createdBy
                )}{' '}
                • {formatDateTime(application.createdAt)} • Last Updated{' '}
                {formatDateTime(application.updatedAt)}
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {canEdit && (
              <Link
                to={resolveModulePath(
                  basePath,
                  `applications/${application.id}/edit`
                )}
                className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
              >
                <Edit3 size={14} />
                <span>
                  {application.status === APPLICATION_STATUS.CORRECTION_REQUIRED
                    ? 'Edit & Resubmit'
                    : 'Edit Draft'}
                </span>
              </Link>
            )}
            {canDelete && (
              <button
                type="button"
                className="btn btn-sm btn-itfd-danger d-inline-flex align-items-center gap-1"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 size={14} />
                <span>Delete Draft</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="row g-3 mb-3">
        {/* Director Personal Details */}
        <div className="col-12 col-lg-6">
          <div className="itfd-card h-100">
            <div className="itfd-card-header">
              <h3 className="itfd-card-title">
                <User size={17} className="text-warning" />
                <span>Director Personal Details</span>
              </h3>
            </div>
            <div className="p-3 small row g-3">
              <div className="col-6">
                <div className="itfd-text-secondary">Director Full Name</div>
                <div className="fw-semibold">
                  {application.directorFullName || '—'}
                </div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">Identification Type</div>
                <div>{application.identificationType || '—'}</div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">
                  {application.identificationType === IDENTIFICATION_TYPE.PASSPORT
                    ? 'Passport Number'
                    : 'NIC Number'}
                </div>
                <div className="itfd-mono fw-semibold">
                  {application.identificationType === IDENTIFICATION_TYPE.PASSPORT
                    ? application.passportNumber || '—'
                    : application.nicNumber || '—'}
                </div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">Personal TIN</div>
                <div className="itfd-mono">
                  {application.personalTin || '—'}
                </div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">Contact Number</div>
                <div>{application.contactNumber || '—'}</div>
              </div>
              <div className="col-12">
                <div className="itfd-text-secondary">Residential Address</div>
                <div>{application.residentialAddress || '—'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Linked Company Details */}
        <div className="col-12 col-lg-6">
          <div className="itfd-card h-100">
            <div className="itfd-card-header">
              <h3 className="itfd-card-title">
                <Building2 size={17} className="text-warning" />
                <span>Linked Company Details</span>
              </h3>
            </div>
            <div className="p-3 small row g-3">
              <div className="col-7">
                <div className="itfd-text-secondary">Company Name</div>
                <div className="fw-semibold">
                  {application.companyName || '—'}
                </div>
              </div>
              <div className="col-5">
                <div className="itfd-text-secondary">
                  PV Registration Number
                </div>
                <div className="itfd-mono fw-semibold text-info">
                  {application.pvRegistrationNumber || '—'}
                </div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">
                  Director Appointment Date
                </div>
                <div>{formatDate(application.directorAppointmentDate)}</div>
              </div>
              <div className="col-6">
                <div className="itfd-text-secondary">Assessment Year</div>
                <div className="fw-semibold">
                  {application.assessmentYear || '—'}
                </div>
              </div>
              <div className="col-12">
                <div className="itfd-text-secondary">Company Address</div>
                <div>{application.companyAddress || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Director Income Details */}
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <h3 className="itfd-card-title">
            <Banknote size={17} className="text-warning" />
            <span>Director Income Details ({application.assessmentYear || '—'})</span>
          </h3>
        </div>
        <div className="p-3 small row g-3">
          <div className="col-6 col-md-3">
            <div className="itfd-text-secondary">Director Fees</div>
            <div className="fw-semibold">
              {formatLkr(application.directorFees)}
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="itfd-text-secondary">Salary from Company</div>
            <div className="fw-semibold">
              {formatLkr(application.salaryFromCompany)}
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="itfd-text-secondary">Dividend Income</div>
            <div className="fw-semibold">
              {formatLkr(application.dividendIncome)}
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="itfd-text-secondary">Other Personal Income</div>
            <div className="fw-semibold">
              {formatLkr(application.otherPersonalIncome)}
            </div>
          </div>
          <div className="col-12 pt-2 border-top border-secondary border-opacity-25 d-flex justify-content-between align-items-center">
            <span className="itfd-text-secondary">
              Total Declared Income (Arithmetic Sum — no invented statutory tax rates applied)
            </span>
            <span className="h6 mb-0 fw-bold text-warning">
              {formatLkr(application.totalDeclaredIncome)}
            </span>
          </div>
        </div>
      </div>

      {/* Supporting Documents */}
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <h3 className="itfd-card-title">
            <FolderOpen size={17} className="text-warning" />
            <span>Supporting Documents</span>
          </h3>
          <span className="small itfd-text-secondary">
            {isStorageAvailable
              ? 'Firebase Storage Active'
              : 'Checklist Mode (Storage Disabled)'}
          </span>
        </div>
        <div className="p-3">
          <div className="itfd-table-wrap">
            <table className="itfd-table">
              <thead>
                <tr>
                  <th>Document Category</th>
                  <th>Checklist Status</th>
                  <th>Reference Notes</th>
                  <th>Uploaded File</th>
                </tr>
              </thead>
              <tbody>
                {ITFD_DOCUMENT_CATEGORIES.map((cat) => {
                  const docEntry = application.documents?.[cat.key];
                  return (
                    <tr key={cat.key}>
                      <td className="fw-medium">{cat.label}</td>
                      <td>
                        <span className="itfd-badge itfd-badge-draft">
                          {docEntry?.availabilityStatus || 'Pending'}
                        </span>
                      </td>
                      <td className="itfd-text-secondary small">
                        {docEntry?.referenceNote || '—'}
                      </td>
                      <td>
                        {docEntry?.file?.storagePath ? (
                          <div className="d-flex align-items-center gap-2">
                            <span className="small">
                              {docEntry.file.fileName} (
                              {formatFileSize(docEntry.file.fileSize)})
                            </span>
                            {isStorageAvailable && (
                              <button
                                type="button"
                                className="btn btn-sm btn-itfd-cyan py-0 px-2 d-inline-flex align-items-center gap-1"
                                onClick={() => handlePreview(docEntry.file)}
                              >
                                <Eye size={13} />
                                <span>Preview</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="itfd-text-secondary small">
                            No file uploaded
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Fee & Payment Panel */}
      <PaymentPanel application={application} canEdit={Boolean(user?.uid)} />

      {/* Admin Review Panel */}
      <AdminReviewPanel application={application} />

      {/* RAMIS Tracking Panel */}
      <RamisTrackingPanel application={application} />

      {/* Activity Timeline */}
      <div className="itfd-card">
        <div className="itfd-card-header">
          <h3 className="itfd-card-title">
            <History size={17} className="text-warning" />
            <span>Application Activity History</span>
          </h3>
        </div>
        <div className="p-3">
          <HistoryTimeline
            activities={activities}
            loading={activityLoading}
            error={activityError}
          />
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        title="Delete Draft Application"
        variant="danger"
        confirmLabel="Delete Draft"
        loading={deleting}
        message={`Permanently delete Draft ${application.referenceNumber}? This cannot be undone and releases its duplicate registry key.`}
        onCancel={() => !deleting && setDeleteOpen(false)}
        onConfirm={handleDeleteDraft}
      />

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
