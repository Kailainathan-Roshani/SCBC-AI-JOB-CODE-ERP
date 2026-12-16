import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  ClipboardCheck,
  Printer,
  HardDrive,
} from 'lucide-react';
import ConfirmActionModal from '../components/ConfirmActionModal';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import HistoryTimeline from '../components/HistoryTimeline';
import PaymentPanel from '../components/PaymentPanel';
import RamisTrackingPanel from '../components/RamisTrackingPanel';
import StatusBadge from '../components/StatusBadge';
import { CATEGORY_CONFIG } from '../constants/categories';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  STORAGE_DISABLED_NOTICE,
} from '../constants/documents';
import {
  APPLICATION_STATUSES,
  isDeletableApplicationStatus,
  isEditableApplicationStatus,
} from '../constants/statuses';
import { useApplicationDetail } from '../hooks/useApplicationDetail';
import { useAuth } from '../hooks/useAuth';
import {
  completeApplication,
  deleteDraftApplication,
  recordRamisSubmission,
  updatePaymentDetails,
} from '../services/applicationService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    application,
    activity,
    loading,
    error,
    activityError,
    refreshActivity,
  } = useApplicationDetail(id);

  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (loading) {
    return (
      <div className="scbc-panel p-4 text-center text-scbc-muted">
        Loading application details from Firestore...
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <FirebaseNoticeBanner error={error} />
        <Link to="/applications" className="btn btn-sm btn-scbc-outline">
          Back to Applications
        </Link>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="scbc-panel p-4">
        <h2 className="h5 fw-bold">Application Not Found</h2>
        <p className="small text-scbc-muted mb-3">
          No document found in <code>itfc_applications</code> with ID{' '}
          <code>{id}</code>.
        </p>
        <Link to="/applications" className="btn btn-sm btn-scbc-outline">
          Back to Applications
        </Link>
      </div>
    );
  }

  const categoryCfg = application.taxpayerCategory
    ? CATEGORY_CONFIG[application.taxpayerCategory]
    : null;
  const income = application.incomeDetails || {};
  const docs = application.supportingDocuments || {};

  const handleSavePayment = async (paymentData) => {
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await updatePaymentDetails(application.id, paymentData, currentUser);
      await refreshActivity();
      setActionSuccess('Payment information updated successfully.');
      return true;
    } catch (err) {
      setActionError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleRecordRamis = async (ramisData) => {
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await recordRamisSubmission(application.id, ramisData, currentUser);
      await refreshActivity();
      setActionSuccess('RAMIS submission details recorded.');
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async (completionData) => {
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await completeApplication(application.id, completionData, currentUser);
      await refreshActivity();
      setActionSuccess('Application marked as Completed.');
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDraft = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await deleteDraftApplication(application.id, currentUser);
      setConfirmDeleteOpen(false);
      navigate('/applications');
    } catch (err) {
      setConfirmDeleteOpen(false);
      setActionError(err);
      setBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <h2 className="h4 fw-bold font-mono mb-0">
              {application.referenceNumber}
            </h2>
            <StatusBadge status={application.status} />
          </div>
          <div className="small text-scbc-muted">
            Created: {formatDateTime(application.createdAt)} Â· Last Updated:{' '}
            {formatDateTime(application.updatedAt)}
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 no-print">
          <Link
            to="/applications"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>

          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print</span>
          </button>

          {isEditableApplicationStatus(application.status) && (
            <Link
              to={`/applications/${application.id}/edit`}
              className="btn btn-sm btn-scbc-cyan d-inline-flex align-items-center gap-1"
            >
              <Edit3 size={14} />
              <span>
                {application.status === APPLICATION_STATUSES.CORRECTION_REQUIRED
                  ? 'Fix & Resubmit'
                  : 'Edit Draft'}
              </span>
            </Link>
          )}

          {(application.status === APPLICATION_STATUSES.PENDING_VERIFICATION ||
            application.status === APPLICATION_STATUSES.READY_FOR_RAMIS ||
            application.status === APPLICATION_STATUSES.SUBMITTED_TO_RAMIS) && (
            <Link
              to={`/review/${application.id}`}
              className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
            >
              <ClipboardCheck size={14} />
              <span>Open Admin Review</span>
            </Link>
          )}

          {isDeletableApplicationStatus(application.status) && (
            <button
              type="button"
              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 size={14} />
              <span>Delete Draft</span>
            </button>
          )}
        </div>
      </div>

      {actionError && <FirebaseNoticeBanner error={actionError} />}
      {activityError && <FirebaseNoticeBanner error={activityError} />}

      {actionSuccess && (
        <div className="scbc-notice scbc-notice-success" role="status">
          {actionSuccess}
        </div>
      )}

      {application.reviewInfo?.correctionRemarks && (
        <div className="scbc-notice scbc-notice-warning" role="alert">
          <div className="fw-semibold">Correction Remarks</div>
          <div className="small mt-1">
            {application.reviewInfo.correctionRemarks}
          </div>
        </div>
      )}

      {/* Client Basic Information & Income Details */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <h3 className="h6 mb-0 fw-bold">Client Basic Information</h3>
              <span className="small font-mono text-scbc-cyan">
                AY {application.assessmentYear || 'â€”'}
              </span>
            </div>
            <div className="scbc-panel-body">
              <div className="row g-3 small">
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Full Name</div>
                  <div className="fw-semibold mt-1">
                    {application.fullName || 'â€”'}
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">NIC Number</div>
                  <div className="fw-semibold font-mono mt-1">
                    {application.nic || 'â€”'}
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Primary Contact</div>
                  <div className="mt-1">{application.phone || 'â€”'}</div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Secondary Contact</div>
                  <div className="mt-1">{application.secondaryPhone || 'â€”'}</div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Email</div>
                  <div className="mt-1">{application.email || 'â€”'}</div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Existing TIN</div>
                  <div className="font-mono mt-1">
                    {application.tinNumber || 'â€”'}
                  </div>
                </div>
                <div className="col-12">
                  <div className="text-scbc-muted">Address</div>
                  <div className="mt-1">{application.address || 'â€”'}</div>
                </div>
                {application.clientNotes && (
                  <div className="col-12">
                    <div className="text-scbc-muted">Client Notes</div>
                    <div className="mt-1">{application.clientNotes}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <h3 className="h6 mb-0 fw-bold">Taxpayer Category &amp; Income</h3>
              <span className="scbc-badge scbc-badge-pending">
                {application.taxpayerCategory || 'Unspecified'}
              </span>
            </div>
            <div className="scbc-panel-body">
              {categoryCfg ? (
                <div className="row g-3 small">
                  {categoryCfg.fields.map((field) => {
                    const val = income[field.name];
                    let formatted = 'â€”';
                    if (field.type === 'checkbox') {
                      formatted = val ? 'Confirmed (Yes)' : 'Not Confirmed';
                    } else if (field.type === 'number') {
                      formatted = formatCurrency(val);
                    } else {
                      formatted = val || 'â€”';
                    }

                    return (
                      <div
                        key={field.name}
                        className={field.type === 'textarea' ? 'col-12' : 'col-sm-6'}
                      >
                        <div className="text-scbc-muted">{field.label}</div>
                        <div className="fw-semibold mt-1">{formatted}</div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="small text-scbc-muted">
                  No taxpayer category selected yet.
                </div>
              )}

              <hr className="border-secondary my-3" />

              <div className="row g-2 small">
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Client Info Verified</div>
                  <div className="fw-semibold mt-1">
                    {application.reviewInfo?.verifiedClientInfo
                      ? 'Yes (Verified)'
                      : 'Pending'}
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="text-scbc-muted">Documents Verified</div>
                  <div className="fw-semibold mt-1">
                    {application.reviewInfo?.verifiedDocuments
                      ? 'Yes (Verified)'
                      : 'Pending'}
                  </div>
                </div>
                {application.reviewInfo?.reviewNotes && (
                  <div className="col-12">
                    <div className="text-scbc-muted">Review Notes</div>
                    <div className="mt-1">
                      {application.reviewInfo.reviewNotes}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Supporting Document Checklist */}
      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <h3 className="h6 mb-0 fw-bold">Supporting Document Checklist</h3>
          <span className="small text-scbc-muted d-inline-flex align-items-center gap-1">
            <HardDrive size={14} />
            <span>Storage Disabled</span>
          </span>
        </div>
        <div className="scbc-panel-body">
          <div className="scbc-notice scbc-notice-info mb-3 small">
            {STORAGE_DISABLED_NOTICE}
          </div>
          <div className="row g-2">
            {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
              const entry = docs[item.key] || {};
              return (
                <div key={item.key} className="col-md-6 col-xl-4">
                  <div
                    className={`scbc-doc-card ${
                      entry.status === 'Provided' ? 'provided' : ''
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="small fw-semibold">{item.label}</div>
                      <span
                        className={`scbc-badge ${
                          entry.status === 'Provided'
                            ? 'scbc-badge-completed'
                            : 'scbc-badge-draft'
                        }`}
                      >
                        {entry.status || 'Not Provided'}
                      </span>
                    </div>
                    {entry.referenceNote && (
                      <div className="small text-scbc-muted mt-2">
                        Ref: {entry.referenceNote}
                      </div>
                    )}
                    {entry.verifiedByAdmin && (
                      <div className="small text-scbc-emerald mt-1">
                        Verified by Admin
                        {entry.adminNote ? ` â€” ${entry.adminNote}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <PaymentPanel
        application={application}
        onSavePayment={handleSavePayment}
        saving={busy}
      />

      <RamisTrackingPanel
        application={application}
        onRecordRamis={handleRecordRamis}
        onCompleteApplication={handleComplete}
        submitting={busy}
      />

      <HistoryTimeline
        reviewHistory={application.reviewHistory || []}
        activityItems={activity}
      />

      <ConfirmActionModal
        open={confirmDeleteOpen}
        title="Delete Draft Application"
        message={`Permanently delete Draft application ${application.referenceNumber} (${application.fullName})?`}
        confirmLabel="Delete Draft"
        confirmVariant="danger"
        busy={busy}
        onConfirm={handleDeleteDraft}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}

