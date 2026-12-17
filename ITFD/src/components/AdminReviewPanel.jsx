import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { APPLICATION_STATUS } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import {
  approveItfdApplication,
  returnItfdForCorrection,
} from '../services/itfdService';
import { formatDateTime, getSafeActorLabel } from '../utils/formatters';
import { canUserPerformAdminReview } from '../utils/workflow';

export default function AdminReviewPanel({ application, onCompleted }) {
  const { user, isSharedTesting } = useAuth();
  const [checks, setChecks] = useState({
    clientVerified: Boolean(application?.review?.clientVerified),
    companyVerified: Boolean(application?.review?.companyVerified),
    documentsVerified: Boolean(application?.review?.documentsVerified),
  });
  const [remarks, setRemarks] = useState(
    application?.review?.adminRemarks || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  if (!application) return null;

  const isPending =
    application.status === APPLICATION_STATUS.PENDING_VERIFICATION;
  const canReview = canUserPerformAdminReview(user, isSharedTesting);
  const allChecked =
    checks.clientVerified && checks.companyVerified && checks.documentsVerified;

  async function handleApprove() {
    setError(null);
    setSuccessMsg(null);
    if (!allChecked) {
      setError(
        'Confirm Client Information, Company Information, and Document Verification before approving.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await approveItfdApplication({
        applicationId: application.id,
        verificationChecks: checks,
        adminRemarks: remarks,
        user,
      });
      setSuccessMsg(
        'Application approved and transitioned to Ready for RAMIS Submission.'
      );
      if (typeof onCompleted === 'function') onCompleted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturnCorrection() {
    setError(null);
    setSuccessMsg(null);
    if (!remarks.trim()) {
      setError(
        'Admin Remarks explaining the required correction are mandatory when returning an application.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await returnItfdForCorrection({
        applicationId: application.id,
        verificationChecks: checks,
        correctionRemarks: remarks,
        user,
      });
      setSuccessMsg('Application returned with Correction Required status.');
      if (typeof onCompleted === 'function') onCompleted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="itfd-card mb-3">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <ShieldCheck size={18} className="text-warning" />
          <span>Admin Review & Verification</span>
        </h3>
        {application.review?.reviewedAt && (
          <span className="small itfd-text-secondary">
            Last reviewed by{' '}
            {getSafeActorLabel(
              application.review.reviewedByName || application.review.reviewedBy
            )}{' '}
            • {formatDateTime(application.review.reviewedAt)}
          </span>
        )}
      </div>

      <div className="p-3">
        {isSharedTesting && (
          <div className="itfd-notice itfd-notice-cyan mb-3">
            <Info size={16} className="flex-shrink-0 mt-1" />
            <div className="small">
              Demo Mode Testing: Review actions operate only on isolated{' '}
              <code>itfd_demo_*</code> records. Production approval security
              enforces an active <code>admin</code> role in{' '}
              <code>users/{'{uid}'}</code> via Firestore Security Rules.
            </div>
          </div>
        )}

        {!isSharedTesting && !canReview && (
          <div className="itfd-notice itfd-notice-gold mb-3">
            <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
            <div className="small">
              Production Admin role (<code>users/{'{uid}'}.role == 'admin'</code>)
              is required to approve or return ITFD applications.
            </div>
          </div>
        )}

        {application.review?.correctionRemarks && (
          <div className="itfd-notice itfd-notice-red mb-3">
            <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
            <div className="small">
              <strong>Previous Correction Remarks:</strong>{' '}
              {application.review.correctionRemarks}
            </div>
          </div>
        )}

        {error && (
          <div className="itfd-notice itfd-notice-red mb-3" role="alert">
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="itfd-notice itfd-notice-emerald mb-3" role="status">
            <span>{successMsg}</span>
          </div>
        )}

        {!isPending ? (
          <div className="itfd-panel p-3 small itfd-text-secondary">
            Review & Verification actions are only active while the application
            is in <strong>Pending Verification</strong> status. Current status:{' '}
            <strong className="text-white">{application.status}</strong>.
          </div>
        ) : (
          <>
            <div className="row g-2 mb-3">
              <div className="col-md-4">
                <label className="itfd-panel p-2 d-flex align-items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={checks.clientVerified}
                    disabled={!canReview || submitting}
                    onChange={(e) =>
                      setChecks((prev) => ({
                        ...prev,
                        clientVerified: e.target.checked,
                      }))
                    }
                  />
                  <span className="small fw-semibold">
                    Client Information Verification
                  </span>
                </label>
              </div>
              <div className="col-md-4">
                <label className="itfd-panel p-2 d-flex align-items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={checks.companyVerified}
                    disabled={!canReview || submitting}
                    onChange={(e) =>
                      setChecks((prev) => ({
                        ...prev,
                        companyVerified: e.target.checked,
                      }))
                    }
                  />
                  <span className="small fw-semibold">
                    Company Information Verification
                  </span>
                </label>
              </div>
              <div className="col-md-4">
                <label className="itfd-panel p-2 d-flex align-items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={checks.documentsVerified}
                    disabled={!canReview || submitting}
                    onChange={(e) =>
                      setChecks((prev) => ({
                        ...prev,
                        documentsVerified: e.target.checked,
                      }))
                    }
                  />
                  <span className="small fw-semibold">
                    Document Verification
                  </span>
                </label>
              </div>
            </div>

            <div className="mb-3">
              <label
                htmlFor="itfd-admin-remarks"
                className="form-label itfd-form-label"
              >
                Admin Remarks (Required if returning for correction)
              </label>
              <textarea
                id="itfd-admin-remarks"
                rows={3}
                className="form-control itfd-textarea"
                placeholder="Enter verification notes or specific correction instructions..."
                value={remarks}
                disabled={!canReview || submitting}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>

            <div className="d-flex justify-content-end gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-sm btn-itfd-danger d-inline-flex align-items-center gap-1"
                disabled={!canReview || submitting}
                onClick={handleReturnCorrection}
              >
                <AlertTriangle size={15} />
                <span>
                  {submitting ? 'Processing...' : 'Return for Correction'}
                </span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-itfd-emerald d-inline-flex align-items-center gap-1"
                disabled={!canReview || submitting || !allChecked}
                onClick={handleApprove}
              >
                <CheckCircle2 size={15} />
                <span>
                  {submitting ? 'Processing...' : 'Approve Application'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
