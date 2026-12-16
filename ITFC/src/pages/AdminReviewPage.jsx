import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClipboardCheck, ExternalLink } from 'lucide-react';
import AdminReviewPanel from '../components/AdminReviewPanel';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import HistoryTimeline from '../components/HistoryTimeline';
import PaymentPanel from '../components/PaymentPanel';
import RamisTrackingPanel from '../components/RamisTrackingPanel';
import StatusBadge from '../components/StatusBadge';
import { CATEGORY_CONFIG } from '../constants/categories';
import { APPLICATION_STATUSES } from '../constants/statuses';
import { useApplicationDetail } from '../hooks/useApplicationDetail';
import { useApplications } from '../hooks/useApplications';
import { useAuth } from '../hooks/useAuth';
import {
  completeApplication,
  recordRamisSubmission,
  submitAdminReview,
  updatePaymentDetails,
} from '../services/applicationService';
import { formatCurrency } from '../utils/formatters';

const QUEUE_TABS = [
  { key: APPLICATION_STATUSES.PENDING_VERIFICATION, label: 'Pending Verification' },
  { key: APPLICATION_STATUSES.READY_FOR_RAMIS, label: 'Ready for RAMIS' },
  { key: APPLICATION_STATUSES.SUBMITTED_TO_RAMIS, label: 'Submitted to RAMIS' },
  { key: APPLICATION_STATUSES.CORRECTION_REQUIRED, label: 'Correction Required' },
  { key: 'ALL', label: 'All Non-Draft' },
];

export default function AdminReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { applications, loading: listLoading, error: listError } = useApplications();

  const [activeTab, setActiveTab] = useState(
    APPLICATION_STATUSES.PENDING_VERIFICATION
  );
  const [selectedId, setSelectedId] = useState(id || '');
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id) {
      setSelectedId(id);
    }
  }, [id]);

  const queueApps = useMemo(() => {
    const nonDraft = applications.filter(
      (a) => a.status !== APPLICATION_STATUSES.DRAFT
    );
    if (activeTab === 'ALL') return nonDraft;
    return nonDraft.filter((a) => a.status === activeTab);
  }, [applications, activeTab]);

  useEffect(() => {
    if (!selectedId && queueApps.length > 0) {
      setSelectedId(queueApps[0].id);
    }
  }, [queueApps, selectedId]);

  const {
    application: selectedApp,
    activity,
    loading: detailLoading,
    error: detailError,
    refreshActivity,
  } = useApplicationDetail(selectedId);

  const handleSelectApp = (appId) => {
    setSelectedId(appId);
    setActionError(null);
    setActionSuccess('');
    navigate(`/review/${appId}`);
  };

  const handleReviewDecision = async (reviewPayload) => {
    if (!selectedApp) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await submitAdminReview(selectedApp.id, {
        ...reviewPayload,
        actor: currentUser,
      });
      await refreshActivity();
      setActionSuccess(
        reviewPayload.decision === 'approve'
          ? `Approved ${selectedApp.referenceNumber} for RAMIS submission.`
          : `Returned ${selectedApp.referenceNumber} for correction.`
      );
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSavePayment = async (paymentData) => {
    if (!selectedApp) return false;
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await updatePaymentDetails(selectedApp.id, paymentData, currentUser);
      await refreshActivity();
      setActionSuccess('Payment tracking updated.');
      return true;
    } catch (err) {
      setActionError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleRecordRamis = async (ramisData) => {
    if (!selectedApp) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await recordRamisSubmission(selectedApp.id, ramisData, currentUser);
      await refreshActivity();
      setActionSuccess('RAMIS submission recorded.');
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async (completionData) => {
    if (!selectedApp) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess('');
    try {
      await completeApplication(selectedApp.id, completionData, currentUser);
      await refreshActivity();
      setActionSuccess('Application marked Completed.');
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const categoryCfg = selectedApp?.taxpayerCategory
    ? CATEGORY_CONFIG[selectedApp.taxpayerCategory]
    : null;

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1">Admin Review &amp; RAMIS Workspace</h2>
          <p className="small text-scbc-muted mb-0">
            Verify taxpayer details and document checklists, approve or return
            for correction, and record RAMIS submission &amp; completion.
          </p>
        </div>
      </div>

      {listError && <FirebaseNoticeBanner error={listError} />}
      {detailError && <FirebaseNoticeBanner error={detailError} />}
      {actionError && <FirebaseNoticeBanner error={actionError} />}

      {actionSuccess && (
        <div className="scbc-notice scbc-notice-success mb-3" role="status">
          {actionSuccess}
        </div>
      )}

      <div className="d-flex flex-wrap gap-2 mb-3">
        {QUEUE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm ${
              activeTab === tab.key ? 'btn-scbc-gold' : 'btn-scbc-outline'
            }`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-4">
          <div className="scbc-panel h-100">
            <div className="scbc-panel-header">
              <div className="d-flex align-items-center gap-2">
                <ClipboardCheck size={17} className="text-scbc-gold" />
                <h3 className="h6 mb-0 fw-bold">Review Queue</h3>
              </div>
              <span className="small text-scbc-muted">
                {queueApps.length} items
              </span>
            </div>

            <div className="scbc-panel-body p-2">
              {listLoading ? (
                <div className="p-3 small text-scbc-muted">
                  Loading review queue...
                </div>
              ) : queueApps.length === 0 ? (
                <div className="p-3 small text-scbc-muted">
                  No applications in "{activeTab}".
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {queueApps.map((app) => {
                    const isSelected = app.id === selectedId;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => handleSelectApp(app.id)}
                        className="w-100 text-start p-3 rounded border"
                        style={{
                          backgroundColor: isSelected
                            ? 'rgba(234, 179, 8, 0.1)'
                            : '#151D2B',
                          borderColor: isSelected
                            ? '#EAB308'
                            : 'rgba(148, 163, 184, 0.16)',
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                          <span className="font-mono small fw-bold text-scbc-cyan">
                            {app.referenceNumber}
                          </span>
                          <StatusBadge status={app.status} />
                        </div>
                        <div className="fw-semibold small text-light">
                          {app.fullName || 'Unnamed Client'}
                        </div>
                        <div className="small text-scbc-muted font-mono">
                          {app.nic} · {app.taxpayerCategory || '—'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          {!selectedId ? (
            <div className="scbc-panel p-4 text-center text-scbc-muted">
              Select an application from the review queue to begin verification.
            </div>
          ) : detailLoading ? (
            <div className="scbc-panel p-4 text-center text-scbc-muted">
              Loading selected application...
            </div>
          ) : !selectedApp ? (
            <div className="scbc-panel p-4 text-center text-scbc-muted">
              Selected application was not found in Firestore.
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              <div className="scbc-panel">
                <div className="scbc-panel-header">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h3 className="h5 fw-bold font-mono mb-0">
                        {selectedApp.referenceNumber}
                      </h3>
                      <StatusBadge status={selectedApp.status} />
                    </div>
                    <div className="small text-scbc-muted mt-1">
                      {selectedApp.fullName} · NIC{' '}
                      <span className="font-mono">{selectedApp.nic}</span> ·{' '}
                      {selectedApp.taxpayerCategory}
                    </div>
                  </div>
                  <Link
                    to={`/applications/${selectedApp.id}`}
                    className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                  >
                    <span>Full Details</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
                <div className="scbc-panel-body">
                  <div className="row g-2 small">
                    <div className="col-md-4">
                      <span className="text-scbc-muted">Phone:</span>{' '}
                      {selectedApp.phone || '—'}
                    </div>
                    <div className="col-md-4">
                      <span className="text-scbc-muted">Assessment Year:</span>{' '}
                      <span className="font-mono">
                        {selectedApp.assessmentYear}
                      </span>
                    </div>
                    <div className="col-md-4">
                      <span className="text-scbc-muted">Address:</span>{' '}
                      {selectedApp.address || '—'}
                    </div>
                    {categoryCfg &&
                      categoryCfg.fields.map((field) => {
                        const val = selectedApp.incomeDetails?.[field.name];
                        const display =
                          field.type === 'checkbox'
                            ? val
                              ? 'Confirmed'
                              : 'No'
                            : field.type === 'number'
                              ? formatCurrency(val)
                              : val || '—';
                        return (
                          <div key={field.name} className="col-md-6">
                            <span className="text-scbc-muted">
                              {field.label}:
                            </span>{' '}
                            <strong>{display}</strong>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              <AdminReviewPanel
                application={selectedApp}
                onSubmitReview={handleReviewDecision}
                submitting={busy}
              />

              <RamisTrackingPanel
                application={selectedApp}
                onRecordRamis={handleRecordRamis}
                onCompleteApplication={handleComplete}
                submitting={busy}
              />

              <PaymentPanel
                application={selectedApp}
                onSavePayment={handleSavePayment}
                saving={busy}
              />

              <HistoryTimeline
                reviewHistory={selectedApp.reviewHistory || []}
                activityItems={activity}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
