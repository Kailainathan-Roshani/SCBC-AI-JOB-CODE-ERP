import React, { useEffect, useState } from 'react';
import { ClipboardCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import { DOCUMENT_CHECKLIST_ITEMS } from '../constants/documents';
import { APPLICATION_STATUSES } from '../constants/statuses';

export default function AdminReviewPanel({
  application,
  onSubmitReview,
  submitting = false,
}) {
  const [verifiedClientInfo, setVerifiedClientInfo] = useState(
    Boolean(application.reviewInfo?.verifiedClientInfo)
  );
  const [verifiedDocuments, setVerifiedDocuments] = useState(
    Boolean(application.reviewInfo?.verifiedDocuments)
  );
  const [docVerifications, setDocVerifications] = useState({});
  const [reviewNotes, setReviewNotes] = useState(
    application.reviewInfo?.reviewNotes || ''
  );
  const [correctionRemarks, setCorrectionRemarks] = useState(
    application.reviewInfo?.correctionRemarks || ''
  );
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setVerifiedClientInfo(Boolean(application.reviewInfo?.verifiedClientInfo));
    setVerifiedDocuments(Boolean(application.reviewInfo?.verifiedDocuments));
    setReviewNotes(application.reviewInfo?.reviewNotes || '');
    setCorrectionRemarks(application.reviewInfo?.correctionRemarks || '');
    const initialDocs = {};
    for (const item of DOCUMENT_CHECKLIST_ITEMS) {
      const existing = application.supportingDocuments?.[item.key] || {};
      initialDocs[item.key] = {
        verifiedByAdmin: Boolean(existing.verifiedByAdmin),
        adminNote: existing.adminNote || '',
      };
    }
    setDocVerifications(initialDocs);
    setLocalError('');
  }, [application]);

  const isPending =
    application.status === APPLICATION_STATUSES.PENDING_VERIFICATION;

  const toggleDocVerified = (key, checked) => {
    setDocVerifications((prev) => ({
      ...prev,
      [key]: { ...prev[key], verifiedByAdmin: checked },
    }));
  };

  const updateDocAdminNote = (key, note) => {
    setDocVerifications((prev) => ({
      ...prev,
      [key]: { ...prev[key], adminNote: note },
    }));
  };

  const handleDecision = async (decision) => {
    setLocalError('');
    if (decision === 'approve' && (!verifiedClientInfo || !verifiedDocuments)) {
      setLocalError(
        'Confirm both Client Information Verification and Supporting Document Checklist Verification before approving for RAMIS.'
      );
      return;
    }
    if (decision === 'correction' && !correctionRemarks.trim()) {
      setLocalError(
        'Correction remarks are required when returning an application for correction.'
      );
      return;
    }

    await onSubmitReview?.({
      decision,
      verifiedClientInfo,
      verifiedDocuments,
      documentVerifications: docVerifications,
      reviewNotes,
      correctionRemarks,
    });
  };

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <ClipboardCheck size={18} className="text-scbc-gold" />
          <h3 className="h6 mb-0 fw-bold">Admin Verification &amp; Review</h3>
        </div>
        <span className="small text-scbc-muted">
          {isPending
            ? 'Action required: Approve or Return for Correction'
            : `Current Status: ${application.status}`}
        </span>
      </div>

      <div className="scbc-panel-body">
        {localError && (
          <div className="scbc-notice scbc-notice-danger mb-3" role="alert">
            {localError}
          </div>
        )}

        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <div className="form-check p-3 rounded border border-secondary bg-dark h-100">
              <input
                id="rev-client-info"
                type="checkbox"
                className="form-check-input ms-0 me-2"
                checked={verifiedClientInfo}
                disabled={!isPending || submitting}
                onChange={(e) => setVerifiedClientInfo(e.target.checked)}
              />
              <label className="form-check-label fw-semibold" htmlFor="rev-client-info">
                Client Information Verified
              </label>
              <div className="small text-scbc-muted mt-1">
                Confirm full name, NIC, contact details, category, and income
                figures match taxpayer records.
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="form-check p-3 rounded border border-secondary bg-dark h-100">
              <input
                id="rev-docs-info"
                type="checkbox"
                className="form-check-input ms-0 me-2"
                checked={verifiedDocuments}
                disabled={!isPending || submitting}
                onChange={(e) => setVerifiedDocuments(e.target.checked)}
              />
              <label className="form-check-label fw-semibold" htmlFor="rev-docs-info">
                Document Checklist Verified
              </label>
              <div className="small text-scbc-muted mt-1">
                Confirm supporting document checklist statuses and reference notes
                are complete.
              </div>
            </div>
          </div>
        </div>

        <div className="mb-3">
          <div className="small fw-semibold text-scbc-cyan mb-2">
            Document Checklist Verification
          </div>
          <div className="row g-2">
            {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
              const appDoc = application.supportingDocuments?.[item.key] || {};
              const revDoc = docVerifications[item.key] || {};
              return (
                <div key={item.key} className="col-md-6">
                  <div className="scbc-panel-secondary p-2 px-3">
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <div className="form-check mb-0">
                        <input
                          id={`admin-doc-${item.key}`}
                          type="checkbox"
                          className="form-check-input"
                          checked={Boolean(revDoc.verifiedByAdmin)}
                          disabled={!isPending || submitting}
                          onChange={(e) =>
                            toggleDocVerified(item.key, e.target.checked)
                          }
                        />
                        <label
                          className="form-check-label small fw-semibold"
                          htmlFor={`admin-doc-${item.key}`}
                        >
                          {item.label}
                        </label>
                      </div>
                      <span className="small text-scbc-muted">
                        {appDoc.status || 'Not Provided'}
                      </span>
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm mt-2"
                      placeholder="Reviewer document note"
                      disabled={!isPending || submitting}
                      value={revDoc.adminNote || ''}
                      onChange={(e) => updateDocAdminNote(item.key, e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label" htmlFor="admin-review-notes">
              Admin Review Notes
            </label>
            <textarea
              id="admin-review-notes"
              rows="2"
              className="form-control"
              placeholder="Internal verification remarks"
              disabled={!isPending || submitting}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor="admin-correction-remarks">
              Correction Remarks (Required if returning for correction)
            </label>
            <textarea
              id="admin-correction-remarks"
              rows="2"
              className="form-control"
              placeholder="Specify exact errors or missing items to correct"
              disabled={!isPending || submitting}
              value={correctionRemarks}
              onChange={(e) => setCorrectionRemarks(e.target.value)}
            />
          </div>
        </div>

        {isPending && (
          <div className="d-flex flex-wrap justify-content-end gap-2 mt-3 pt-3 border-top border-secondary">
            <button
              type="button"
              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1"
              disabled={submitting}
              onClick={() => handleDecision('correction')}
            >
              <RotateCcw size={15} />
              <span>Return for Correction</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-scbc-emerald d-inline-flex align-items-center gap-1"
              disabled={submitting}
              onClick={() => handleDecision('approve')}
            >
              <CheckCircle2 size={15} />
              <span>Approve for RAMIS Submission</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
