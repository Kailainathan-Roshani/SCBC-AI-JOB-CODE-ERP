import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  ClipboardCheck,
  FileEdit,
  FileSpreadsheet,
  Printer,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WorkflowStepper from '../components/WorkflowStepper.jsx';
import DocumentChecklistSection from '../components/DocumentChecklistSection.jsx';
import PaymentInfoCard from '../components/PaymentInfoCard.jsx';
import PaymentModal from '../components/PaymentModal.jsx';
import HistoryTimeline from '../components/HistoryTimeline.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { ITFB_STATUS } from '../constants/statuses.js';
import {
  isDeletableStatus,
  isEditableStatus,
  isPaymentEditableStatus,
} from '../constants/workflow.js';
import { formatDateTime } from '../utils/dateUtils.js';
import { formatActorLabel } from '../utils/formatters.js';
import { validateForSubmission } from '../utils/validators.js';
import {
  deleteDraftApplication,
  submitApplication,
  updateApplicationPayment,
} from '../services/applicationService.js';
import { formatFirebaseError } from '../firebase.js';
import { useApplicationDetails } from '../hooks/useApplicationDetails.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

export default function ApplicationDetailsPage({ metrics }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const {
    application,
    history,
    historyWarnings,
    loading,
    historyLoading,
    error,
    isPermissionDenied,
    refreshHistory,
  } = useApplicationDetails(id);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSavePayment = async (paymentData) => {
    setSavingPayment(true);
    try {
      await updateApplicationPayment(id, paymentData, user);
      showSuccess('Payment information updated.', 'Payment Updated');
      setPaymentModalOpen(false);
      await refreshHistory();
    } catch (err) {
      showError(formatFirebaseError(err), 'Payment Update Failed');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeleteDraft = async () => {
    setDeleting(true);
    try {
      await deleteDraftApplication(id, user);
      showSuccess(
        `Draft ${application.referenceNumber} deleted.`,
        'Draft Deleted'
      );
      navigate('/applications');
    } catch (err) {
      showError(formatFirebaseError(err), 'Delete Failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickSubmit = async () => {
    if (!application) return;
    const errs = validateForSubmission(application);
    if (Object.keys(errs).length > 0) {
      showError(
        `${Object.values(errs)[0]} Open Edit Form to complete required fields.`,
        'Cannot Submit Yet'
      );
      return;
    }
    setSubmitting(true);
    try {
      await submitApplication(application.id, application, user);
      showSuccess(
        `Application ${application.referenceNumber} submitted for verification.`,
        'Submitted'
      );
      await refreshHistory();
    } catch (err) {
      showError(formatFirebaseError(err), 'Submit Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const needsAdminQueue =
    application &&
    [
      ITFB_STATUS.PENDING_VERIFICATION,
      ITFB_STATUS.READY_FOR_RAMIS,
      ITFB_STATUS.SUBMITTED_TO_RAMIS,
    ].includes(application.status);

  return (
    <AppLayout
      title={
        application
          ? `Application ${application.referenceNumber}`
          : 'Application Details'
      }
      subtitle="Full ITFB dossier, workflow status, RAMIS tracking & audit trail"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={error}
        isPermissionDenied={isPermissionDenied}
      />

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 scbc-no-print">
        <Link
          to="/applications"
          className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          All Applications
        </Link>

        {application && (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              Print Report
            </button>

            {isEditableStatus(application.status) && (
              <Link
                to={`/applications/${application.id}/edit`}
                className="btn btn-sm btn-scbc-cyan d-inline-flex align-items-center gap-1"
              >
                <FileEdit size={14} />
                {application.status === ITFB_STATUS.CORRECTION_REQUIRED
                  ? 'Fix & Resubmit'
                  : 'Edit Draft'}
              </Link>
            )}

            {application.status === ITFB_STATUS.DRAFT && (
              <button
                type="button"
                className="btn btn-sm btn-scbc-emerald d-inline-flex align-items-center gap-1"
                onClick={handleQuickSubmit}
                disabled={submitting}
              >
                <Send size={14} />
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            )}

            {needsAdminQueue && (
              <Link
                to={`/admin-review/${application.id}`}
                className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
              >
                <ClipboardCheck size={14} />
                Process in Admin Review
              </Link>
            )}

            {isDeletableStatus(application.status) && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                onClick={() => setDeleteModalOpen(true)}
              >
                <Trash2 size={14} />
                Delete Draft
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="scbc-panel p-4 small text-muted">
          Loading application details...
        </div>
      ) : !application ? (
        <div className="scbc-panel p-4">
          <h6 className="fw-semibold mb-1">Application Not Found</h6>
          <p className="small text-muted mb-0">
            No matching record exists for ID <code>{id}</code>, or access is
            restricted.
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* Header Overview */}
          <div className="scbc-panel">
            <div className="scbc-panel-header">
              <div className="d-flex flex-wrap align-items-center gap-3">
                <span className="scbc-ref-code fs-6">
                  {application.referenceNumber}
                </span>
                <StatusBadge status={application.status} />
              </div>
              <div className="small text-muted">
                Created: {formatDateTime(application.createdAt)} · Updated:{' '}
                {formatDateTime(application.updatedAt)}
              </div>
            </div>
            <div className="scbc-panel-body">
              <WorkflowStepper status={application.status} />
            </div>
          </div>

          {application.correctionRemarks && (
            <div className="scbc-alert-warning p-3">
              <div className="d-flex align-items-start gap-2">
                <AlertTriangle size={18} className="text-warning flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-semibold">Correction Remarks</div>
                  <div className="small mt-1">{application.correctionRemarks}</div>
                </div>
              </div>
            </div>
          )}

          {/* Owner & Business Info */}
          <div className="row g-4">
            <div className="col-12 col-lg-6">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <User size={18} className="text-info" />
                    <h6 className="mb-0 fw-semibold">Owner Information</h6>
                  </div>
                </div>
                <div className="scbc-panel-body">
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Owner Full Name</div>
                      <div className="scbc-detail-value">
                        {application.ownerFullName || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">NIC Number</div>
                      <div className="scbc-detail-value">
                        {application.ownerNic || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">NIC Details</div>
                      <div className="scbc-detail-value">
                        {application.ownerNicDetails || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Contact Number</div>
                      <div className="scbc-detail-value">
                        {application.ownerPhone || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Email</div>
                      <div className="scbc-detail-value">
                        {application.ownerEmail || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Residential Address</div>
                      <div className="scbc-detail-value">
                        {application.ownerAddress || '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <Building2 size={18} className="text-warning" />
                    <h6 className="mb-0 fw-semibold">
                      Business & DS Registration Details
                    </h6>
                  </div>
                </div>
                <div className="scbc-panel-body">
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Business Name</div>
                      <div className="scbc-detail-value">
                        {application.businessName || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">DS Registration Number</div>
                      <div className="scbc-detail-value">
                        {application.dsRegistrationNumber || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Business Category</div>
                      <div className="scbc-detail-value">
                        {application.businessCategory || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">DS Division</div>
                      <div className="scbc-detail-value">
                        {application.dsDivision || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Commencement Date</div>
                      <div className="scbc-detail-value">
                        {application.commencementDate || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="scbc-detail-label">Principal Activity</div>
                      <div className="scbc-detail-value">
                        {application.businessNature || '—'}
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="scbc-detail-label">Business Address</div>
                      <div className="scbc-detail-value">
                        {application.businessAddress || '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supporting Checklist */}
          <div className="scbc-panel">
            <div className="scbc-panel-header">
              <h6 className="mb-0 fw-semibold">Supporting Document Checklist</h6>
            </div>
            <div className="scbc-panel-body">
              <DocumentChecklistSection
                checklist={application.documentChecklist}
                mode="readonly"
              />
              {application.supportingNotes && (
                <div className="mt-3 small text-muted">
                  <strong>Supporting Notes:</strong> {application.supportingNotes}
                </div>
              )}
            </div>
          </div>

          {/* Payment, Review & RAMIS Information */}
          <div className="row g-4">
            <div className="col-12 col-lg-4">
              <PaymentInfoCard
                payment={application.payment}
                canEdit={isPaymentEditableStatus(application.status)}
                onEdit={() => setPaymentModalOpen(true)}
              />
            </div>

            <div className="col-12 col-lg-4">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <ClipboardCheck size={18} className="text-info" />
                    <h6 className="mb-0 fw-semibold">Review Information</h6>
                  </div>
                </div>
                <div className="scbc-panel-body">
                  <div className="row g-3">
                    <div className="col-12">
                      <div className="scbc-detail-label">Latest Review Decision</div>
                      <div className="scbc-detail-value">
                        {application.reviewInfo?.decision || 'Pending review'}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="scbc-detail-label">Reviewed At</div>
                      <div className="scbc-detail-value">
                        {formatDateTime(application.reviewInfo?.reviewedAt)}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="scbc-detail-label">Reviewer</div>
                      <div className="scbc-detail-value">
                        {application.reviewInfo?.reviewedBy
                          ? formatActorLabel(application.reviewInfo.reviewedBy)
                          : '—'}
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="scbc-detail-label">Verification Notes</div>
                      <div className="scbc-detail-value">
                        {application.reviewInfo?.verificationNotes || '—'}
                      </div>
                    </div>
                    {application.resubmissionNotes && (
                      <div className="col-12">
                        <div className="scbc-detail-label">
                          Applicant Resubmission Notes
                        </div>
                        <div className="scbc-detail-value">
                          {application.resubmissionNotes}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-4">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <FileSpreadsheet size={18} className="text-success" />
                    <h6 className="mb-0 fw-semibold">RAMIS Information</h6>
                  </div>
                </div>
                <div className="scbc-panel-body">
                  <div className="row g-3">
                    <div className="col-6">
                      <div className="scbc-detail-label">RAMIS Reference</div>
                      <div className="scbc-detail-value">
                        {application.ramisInfo?.ramisReferenceNumber || '—'}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="scbc-detail-label">TIN Number</div>
                      <div className="scbc-detail-value">
                        {application.ramisInfo?.tinNumber || '—'}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="scbc-detail-label">Submitted to RAMIS</div>
                      <div className="scbc-detail-value">
                        {formatDateTime(application.ramisInfo?.submittedToRamisAt)}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="scbc-detail-label">Completed At</div>
                      <div className="scbc-detail-value">
                        {formatDateTime(application.ramisInfo?.completedAt)}
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="scbc-detail-label">RAMIS Remarks</div>
                      <div className="scbc-detail-value">
                        {application.ramisInfo?.ramisRemarks || '—'}
                      </div>
                    </div>
                    {application.ramisInfo?.completionNotes && (
                      <div className="col-12">
                        <div className="scbc-detail-label">Completion Notes</div>
                        <div className="scbc-detail-value">
                          {application.ramisInfo.completionNotes}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Immutable History & Activity */}
          <HistoryTimeline
            entries={history}
            warnings={historyWarnings}
            loading={historyLoading}
          />
        </div>
      )}

      <PaymentModal
        isOpen={paymentModalOpen}
        initialPayment={application?.payment}
        saving={savingPayment}
        onClose={() => setPaymentModalOpen(false)}
        onSave={handleSavePayment}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Draft Application"
        message={
          application
            ? `Permanently delete Draft ${application.referenceNumber}? Only Draft applications can be deleted.`
            : ''
        }
        confirmLabel="Delete Draft"
        busy={deleting}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteDraft}
      />
    </AppLayout>
  );
}
