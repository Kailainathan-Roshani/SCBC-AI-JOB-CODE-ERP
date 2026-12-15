import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  RotateCcw,
  Search,
  Send,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DocumentChecklistSection from '../components/DocumentChecklistSection.jsx';
import PaymentInfoCard from '../components/PaymentInfoCard.jsx';
import PaymentModal from '../components/PaymentModal.jsx';
import HistoryTimeline from '../components/HistoryTimeline.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ITFB_STATUS } from '../constants/statuses.js';
import { isPaymentEditableStatus } from '../constants/workflow.js';
import {
  approveApplicationForRamis,
  completeItfbApplication,
  markSubmittedToRamis,
  returnApplicationForCorrection,
  updateApplicationPayment,
} from '../services/applicationService.js';
import { fetchApplicationHistory } from '../services/activityService.js';
import { formatDateTime } from '../utils/dateUtils.js';
import { formatFirebaseError } from '../firebase.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

const REVIEW_QUEUES = [
  ITFB_STATUS.PENDING_VERIFICATION,
  ITFB_STATUS.READY_FOR_RAMIS,
  ITFB_STATUS.SUBMITTED_TO_RAMIS,
  ITFB_STATUS.CORRECTION_REQUIRED,
  ITFB_STATUS.COMPLETED,
];

export default function AdminReviewPage({
  applications,
  metrics,
  loading,
  error,
  isPermissionDenied,
}) {
  const { id: routeAppId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [activeQueue, setActiveQueue] = useState(ITFB_STATUS.PENDING_VERIFICATION);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(routeAppId || null);

  // Action form states
  const [checklistVerification, setChecklistVerification] = useState({
    ownerNicCopy: false,
    dsRegistrationCertificate: false,
  });
  const [verificationNotes, setVerificationNotes] = useState('');
  const [correctionRemarks, setCorrectionRemarks] = useState('');
  const [ramisReferenceNumber, setRamisReferenceNumber] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [ramisRemarks, setRamisRemarks] = useState('');
  const [completionNotes, setCompletionNotes] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyWarnings, setHistoryWarnings] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

  useEffect(() => {
    if (routeAppId) {
      setSelectedId(routeAppId);
      const match = applications.find((a) => a.id === routeAppId);
      if (match && REVIEW_QUEUES.includes(match.status)) {
        setActiveQueue(match.status);
      }
    }
  }, [routeAppId, applications]);

  const queueCounts = useMemo(() => {
    const map = {};
    REVIEW_QUEUES.forEach((q) => {
      map[q] = applications.filter((a) => a.status === q).length;
    });
    return map;
  }, [applications]);

  const queueItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (app.status !== activeQueue) return false;
      if (!term) return true;
      return [
        app.referenceNumber,
        app.ownerFullName,
        app.ownerNic,
        app.businessName,
        app.dsRegistrationNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [applications, activeQueue, search]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedId) || null,
    [applications, selectedId]
  );

  useEffect(() => {
    if (!selectedApp && queueItems.length > 0 && !routeAppId) {
      setSelectedId(queueItems[0].id);
    }
  }, [queueItems, selectedApp, routeAppId]);

  useEffect(() => {
    if (!selectedApp) {
      setHistory([]);
      setHistoryWarnings([]);
      return;
    }

    setChecklistVerification({
      ownerNicCopy: Boolean(
        selectedApp.documentChecklist?.ownerNicCopy?.adminVerified
      ),
      dsRegistrationCertificate: Boolean(
        selectedApp.documentChecklist?.dsRegistrationCertificate?.adminVerified
      ),
    });
    setVerificationNotes(selectedApp.reviewInfo?.verificationNotes || '');
    setCorrectionRemarks('');
    setRamisReferenceNumber(selectedApp.ramisInfo?.ramisReferenceNumber || '');
    setTinNumber(selectedApp.ramisInfo?.tinNumber || '');
    setRamisRemarks(selectedApp.ramisInfo?.ramisRemarks || '');
    setCompletionNotes(selectedApp.ramisInfo?.completionNotes || '');

    let cancelled = false;
    setHistoryLoading(true);
    fetchApplicationHistory(selectedApp.id)
      .then((res) => {
        if (cancelled) return;
        setHistory(res.entries);
        setHistoryWarnings(res.warnings);
        setHistoryLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setHistoryWarnings([formatFirebaseError(err)]);
        setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedApp]);

  const refreshSelectedHistory = async (appId) => {
    const res = await fetchApplicationHistory(appId);
    setHistory(res.entries);
    setHistoryWarnings(res.warnings);
  };

  const handleSelectApp = (app) => {
    setSelectedId(app.id);
    navigate(`/admin-review/${app.id}`, { replace: true });
  };

  const handleApproveForRamis = async () => {
    if (!selectedApp) return;
    setBusyAction(true);
    try {
      await approveApplicationForRamis(
        selectedApp.id,
        { verificationNotes, checklistVerification },
        user
      );
      showSuccess(
        `${selectedApp.referenceNumber} approved for RAMIS submission.`,
        'Approved for RAMIS'
      );
      setActiveQueue(ITFB_STATUS.READY_FOR_RAMIS);
      await refreshSelectedHistory(selectedApp.id);
    } catch (err) {
      showError(formatFirebaseError(err), 'Approval Failed');
    } finally {
      setBusyAction(false);
    }
  };

  const handleReturnForCorrection = async () => {
    if (!selectedApp) return;
    if (!correctionRemarks.trim()) {
      showError(
        'Enter clear correction remarks before returning the application.',
        'Remarks Required'
      );
      return;
    }
    setBusyAction(true);
    try {
      await returnApplicationForCorrection(
        selectedApp.id,
        { correctionRemarks, checklistVerification },
        user
      );
      showSuccess(
        `${selectedApp.referenceNumber} returned for correction.`,
        'Returned for Correction'
      );
      setActiveQueue(ITFB_STATUS.CORRECTION_REQUIRED);
      await refreshSelectedHistory(selectedApp.id);
    } catch (err) {
      showError(formatFirebaseError(err), 'Return Failed');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRecordRamisSubmission = async () => {
    if (!selectedApp) return;
    if (!ramisReferenceNumber.trim()) {
      showError(
        'Enter the RAMIS reference or acknowledgement number.',
        'RAMIS Reference Required'
      );
      return;
    }
    setBusyAction(true);
    try {
      await markSubmittedToRamis(
        selectedApp.id,
        { ramisReferenceNumber, tinNumber, ramisRemarks },
        user
      );
      showSuccess(
        `Recorded RAMIS submission for ${selectedApp.referenceNumber}.`,
        'Submitted to RAMIS'
      );
      setActiveQueue(ITFB_STATUS.SUBMITTED_TO_RAMIS);
      await refreshSelectedHistory(selectedApp.id);
    } catch (err) {
      showError(formatFirebaseError(err), 'RAMIS Update Failed');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCompleteApplication = async () => {
    if (!selectedApp) return;
    setBusyAction(true);
    try {
      await completeItfbApplication(
        selectedApp.id,
        { tinNumber, ramisReferenceNumber, completionNotes },
        user
      );
      showSuccess(
        `Application ${selectedApp.referenceNumber} marked as Completed.`,
        'Application Completed'
      );
      setActiveQueue(ITFB_STATUS.COMPLETED);
      await refreshSelectedHistory(selectedApp.id);
    } catch (err) {
      showError(formatFirebaseError(err), 'Completion Failed');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSavePayment = async (paymentData) => {
    if (!selectedApp) return;
    setSavingPayment(true);
    try {
      await updateApplicationPayment(selectedApp.id, paymentData, user);
      showSuccess('Payment details updated.', 'Payment Updated');
      setPaymentModalOpen(false);
      await refreshSelectedHistory(selectedApp.id);
    } catch (err) {
      showError(formatFirebaseError(err), 'Payment Update Failed');
    } finally {
      setSavingPayment(false);
    }
  };

  const selectedChecklistWithVerify = selectedApp
    ? {
        ownerNicCopy: {
          ...selectedApp.documentChecklist.ownerNicCopy,
          adminVerified: checklistVerification.ownerNicCopy,
        },
        dsRegistrationCertificate: {
          ...selectedApp.documentChecklist.dsRegistrationCertificate,
          adminVerified: checklistVerification.dsRegistrationCertificate,
        },
      }
    : null;

  return (
    <AppLayout
      title="Admin Review & RAMIS Processing"
      subtitle="Verify applications, return corrections, record RAMIS filings, and complete cases"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={error}
        isPermissionDenied={isPermissionDenied}
      />

      {/* Queue Tabs */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        {REVIEW_QUEUES.map((queueStatus) => {
          const isActive = activeQueue === queueStatus;
          return (
            <button
              key={queueStatus}
              type="button"
              onClick={() => setActiveQueue(queueStatus)}
              className={`btn btn-sm d-inline-flex align-items-center gap-2 ${
                isActive ? 'btn-scbc-cyan' : 'btn-scbc-outline'
              }`}
            >
              <span>{queueStatus}</span>
              <span
                className="badge rounded-pill"
                style={{
                  backgroundColor: isActive
                    ? 'rgba(11, 15, 25, 0.25)'
                    : 'rgba(148, 163, 184, 0.2)',
                  color: isActive ? '#0B0F19' : '#F8FAFC',
                }}
              >
                {queueCounts[queueStatus] || 0}
              </span>
            </button>
          );
        })}
      </div>

      <div className="row g-4">
        {/* Queue List */}
        <div className="col-12 col-xl-4">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <h6 className="mb-0 fw-semibold">{activeQueue}</h6>
              <span className="small text-muted">{queueItems.length} item(s)</span>
            </div>
            <div className="p-3 border-bottom border-secondary border-opacity-25">
              <div className="input-group input-group-sm">
                <span
                  className="input-group-text"
                  style={{
                    backgroundColor: '#0B0F19',
                    borderColor: 'rgba(148, 163, 184, 0.28)',
                    color: '#94A3B8',
                  }}
                >
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Filter queue..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="p-3 small text-muted">Loading queue...</div>
            ) : queueItems.length === 0 ? (
              <EmptyState
                title="Queue is empty"
                description={`No applications are currently in "${activeQueue}" status.`}
              />
            ) : (
              <div className="list-group list-group-flush">
                {queueItems.map((app) => {
                  const active = selectedApp?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelectApp(app)}
                      className="list-group-item list-group-item-action text-start border-secondary border-opacity-25"
                      style={{
                        backgroundColor: active
                          ? 'rgba(34, 211, 238, 0.1)'
                          : 'transparent',
                        color: '#F8FAFC',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="scbc-ref-code">{app.referenceNumber}</span>
                        <span className="small text-muted">
                          {formatDateTime(app.updatedAt)}
                        </span>
                      </div>
                      <div className="fw-semibold small">
                        {app.businessName || 'Unnamed Business'}
                      </div>
                      <div className="small text-muted">
                        {app.ownerFullName} · NIC: {app.ownerNic || '—'} · DS:{' '}
                        {app.dsRegistrationNumber || '—'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Review Workspace */}
        <div className="col-12 col-xl-8">
          {!selectedApp ? (
            <div className="scbc-panel p-4">
              <EmptyState
                title="Select an application to review"
                description="Choose an application from the queue on the left to inspect its details, verify documents, or update its RAMIS workflow status."
              />
            </div>
          ) : (
            <div className="d-flex flex-column gap-4">
              <div className="scbc-panel">
                <div className="scbc-panel-header">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="scbc-ref-code fs-6">
                      {selectedApp.referenceNumber}
                    </span>
                    <StatusBadge status={selectedApp.status} />
                  </div>
                  <Link
                    to={`/applications/${selectedApp.id}`}
                    className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                  >
                    <span>Full Dossier</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>

                <div className="scbc-panel-body">
                  <div className="row g-3 mb-4">
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">Owner Full Name</div>
                      <div className="scbc-detail-value">
                        {selectedApp.ownerFullName || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">Owner NIC</div>
                      <div className="scbc-detail-value">
                        {selectedApp.ownerNic || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">Business Name</div>
                      <div className="scbc-detail-value">
                        {selectedApp.businessName || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">DS Registration No</div>
                      <div className="scbc-detail-value">
                        {selectedApp.dsRegistrationNumber || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">Category</div>
                      <div className="scbc-detail-value">
                        {selectedApp.businessCategory || '—'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="scbc-detail-label">DS Division</div>
                      <div className="scbc-detail-value">
                        {selectedApp.dsDivision || '—'}
                      </div>
                    </div>
                  </div>

                  <DocumentChecklistSection
                    checklist={selectedChecklistWithVerify}
                    mode={
                      selectedApp.status === ITFB_STATUS.PENDING_VERIFICATION
                        ? 'verify'
                        : 'readonly'
                    }
                    onVerifyToggle={(key, checked) =>
                      setChecklistVerification((prev) => ({
                        ...prev,
                        [key]: checked,
                      }))
                    }
                  />
                </div>
              </div>

              {/* Payment Card */}
              <PaymentInfoCard
                payment={selectedApp.payment}
                canEdit={isPaymentEditableStatus(selectedApp.status)}
                onEdit={() => setPaymentModalOpen(true)}
              />

              {/* Workflow Action Box */}
              <div className="scbc-panel">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <ClipboardCheck size={18} className="text-warning" />
                    <h6 className="mb-0 fw-semibold">Workflow Action</h6>
                  </div>
                </div>
                <div className="scbc-panel-body">
                  {selectedApp.status === ITFB_STATUS.PENDING_VERIFICATION && (
                    <div className="row g-4">
                      <div className="col-12 col-md-6">
                        <div className="scbc-panel-secondary p-3 h-100">
                          <h6 className="fw-semibold text-info mb-2">
                            Approve for RAMIS Processing
                          </h6>
                          <p className="small text-muted">
                            Transitions status from{' '}
                            <strong>Pending Verification</strong> to{' '}
                            <strong>Ready for RAMIS Submission</strong>.
                          </p>
                          <div className="mb-3">
                            <label className="form-label">
                              Verification Notes (Optional)
                            </label>
                            <textarea
                              rows={3}
                              className="form-control"
                              placeholder="Enter verification comments..."
                              value={verificationNotes}
                              onChange={(e) =>
                                setVerificationNotes(e.target.value)
                              }
                            />
                          </div>
                          <button
                            type="button"
                            className="btn btn-scbc-emerald w-100 d-inline-flex align-items-center justify-content-center gap-2"
                            onClick={handleApproveForRamis}
                            disabled={busyAction}
                          >
                            <CheckCircle2 size={16} />
                            {busyAction
                              ? 'Processing...'
                              : 'Approve for RAMIS Submission'}
                          </button>
                        </div>
                      </div>

                      <div className="col-12 col-md-6">
                        <div className="scbc-panel-secondary p-3 h-100">
                          <h6 className="fw-semibold text-warning mb-2">
                            Return for Correction
                          </h6>
                          <p className="small text-muted">
                            Transitions status from{' '}
                            <strong>Pending Verification</strong> to{' '}
                            <strong>Correction Required</strong>.
                          </p>
                          <div className="mb-3">
                            <label className="form-label">
                              Correction Remarks{' '}
                              <span className="text-warning">*</span>
                            </label>
                            <textarea
                              rows={3}
                              className="form-control"
                              placeholder="Specify required corrections clearly..."
                              value={correctionRemarks}
                              onChange={(e) =>
                                setCorrectionRemarks(e.target.value)
                              }
                            />
                          </div>
                          <button
                            type="button"
                            className="btn btn-scbc-gold w-100 d-inline-flex align-items-center justify-content-center gap-2"
                            onClick={handleReturnForCorrection}
                            disabled={busyAction}
                          >
                            <RotateCcw size={16} />
                            {busyAction
                              ? 'Returning...'
                              : 'Return for Correction'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedApp.status === ITFB_STATUS.READY_FOR_RAMIS && (
                    <div className="scbc-panel-secondary p-3">
                      <h6 className="fw-semibold text-info mb-2">
                        Record Manual RAMIS Submission
                      </h6>
                      <p className="small text-muted">
                        Manual RAMIS tracking only (no external RAMIS API).
                        Transitions status to <strong>Submitted to RAMIS</strong>.
                      </p>
                      <div className="row g-3 mb-3">
                        <div className="col-md-6">
                          <label className="form-label">
                            RAMIS Reference / Ack Number{' '}
                            <span className="text-warning">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Enter RAMIS acknowledgement/reference"
                            value={ramisReferenceNumber}
                            onChange={(e) =>
                              setRamisReferenceNumber(e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">
                            TIN Number (If Issued)
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Optional at submission"
                            value={tinNumber}
                            onChange={(e) => setTinNumber(e.target.value)}
                          />
                        </div>
                        <div className="col-12">
                          <label className="form-label">RAMIS Submission Remarks</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={ramisRemarks}
                            onChange={(e) => setRamisRemarks(e.target.value)}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-scbc-cyan d-inline-flex align-items-center gap-2"
                        onClick={handleRecordRamisSubmission}
                        disabled={busyAction}
                      >
                        <Send size={15} />
                        {busyAction ? 'Saving...' : 'Mark Submitted to RAMIS'}
                      </button>
                    </div>
                  )}

                  {selectedApp.status === ITFB_STATUS.SUBMITTED_TO_RAMIS && (
                    <div className="scbc-panel-secondary p-3">
                      <h6 className="fw-semibold text-success mb-2">
                        Complete ITFB Application
                      </h6>
                      <p className="small text-muted">
                        Finalizes processing and transitions{' '}
                        <strong>Submitted to RAMIS</strong> to{' '}
                        <strong>Completed</strong>.
                      </p>
                      <div className="row g-3 mb-3">
                        <div className="col-md-6">
                          <label className="form-label">
                            RAMIS Reference Number
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={ramisReferenceNumber}
                            onChange={(e) =>
                              setRamisReferenceNumber(e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Issued TIN Number</label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Enter issued TIN if applicable"
                            value={tinNumber}
                            onChange={(e) => setTinNumber(e.target.value)}
                          />
                        </div>
                        <div className="col-12">
                          <label className="form-label">Completion Notes</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            placeholder="Final processing notes..."
                            value={completionNotes}
                            onChange={(e) => setCompletionNotes(e.target.value)}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-scbc-emerald d-inline-flex align-items-center gap-2"
                        onClick={handleCompleteApplication}
                        disabled={busyAction}
                      >
                        <CheckCircle2 size={15} />
                        {busyAction ? 'Completing...' : 'Complete Application'}
                      </button>
                    </div>
                  )}

                  {selectedApp.status === ITFB_STATUS.CORRECTION_REQUIRED && (
                    <div className="scbc-alert-warning p-3 small">
                      <strong>Awaiting Applicant Resubmission:</strong>{' '}
                      {selectedApp.correctionRemarks || 'Correction remarks recorded.'}{' '}
                      <Link
                        to={`/applications/${selectedApp.id}/edit`}
                        className="ms-2 fw-semibold"
                      >
                        Open Correction Form →
                      </Link>
                    </div>
                  )}

                  {selectedApp.status === ITFB_STATUS.COMPLETED && (
                    <div className="scbc-panel-secondary p-3 small">
                      <strong className="text-success">Processing Completed</strong>
                      <div className="mt-1 text-muted">
                        RAMIS Ref: {selectedApp.ramisInfo?.ramisReferenceNumber || '—'}{' '}
                        · TIN: {selectedApp.ramisInfo?.tinNumber || '—'} · Completed:{' '}
                        {formatDateTime(selectedApp.ramisInfo?.completedAt)}
                      </div>
                    </div>
                  )}

                  {selectedApp.status === ITFB_STATUS.DRAFT && (
                    <div className="small text-muted">
                      This application is still a Draft and has not been submitted
                      for verification.
                    </div>
                  )}
                </div>
              </div>

              <HistoryTimeline
                entries={history}
                warnings={historyWarnings}
                loading={historyLoading}
              />
            </div>
          )}
        </div>
      </div>

      <PaymentModal
        isOpen={paymentModalOpen}
        initialPayment={selectedApp?.payment}
        saving={savingPayment}
        onClose={() => setPaymentModalOpen(false)}
        onSave={handleSavePayment}
      />
    </AppLayout>
  );
}
