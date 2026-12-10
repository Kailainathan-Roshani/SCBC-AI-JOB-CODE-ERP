import { useState } from 'react';
import { reviewApplication } from '../services/curService.js';
import { canAdminReview } from '../utils/workflow.js';

// Rendered strictly for genuine Admin users when application status is Pending Verification.
export default function AdminReviewPanel({ app, user }) {
  const [detailsVerified, setDetailsVerified] = useState(false);
  const [docsVerified, setDocsVerified] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!canAdminReview(app, user)) return null;

  const submitDecision = async (decision) => {
    setBusy(true);
    setError('');
    try {
      await reviewApplication(app, user, decision, remarks);
    } catch (err) {
      setError(err?.message || 'Verification action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card border-warning mb-3">
      <div className="card-header bg-warning-subtle">
        <strong>Admin / Senior Officer Verification</strong>
      </div>
      <div className="card-body">
        {error && (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        )}
        <div className="form-check">
          <input
            id="curChkDetails"
            type="checkbox"
            className="form-check-input"
            checked={detailsVerified}
            onChange={(e) => setDetailsVerified(e.target.checked)}
          />
          <label htmlFor="curChkDetails" className="form-check-label">
            I have verified Applicant, Proprietor / Directors, Tax &amp; Bank, and Fee details
          </label>
        </div>
        <div className="form-check mb-3">
          <input
            id="curChkDocs"
            type="checkbox"
            className="form-check-input"
            checked={docsVerified}
            onChange={(e) => setDocsVerified(e.target.checked)}
          />
          <label htmlFor="curChkDocs" className="form-check-label">
            I have verified all required supporting documents
          </label>
        </div>
        <label htmlFor="curReviewRemarks" className="form-label">
          Review / Correction Remarks (mandatory when requesting corrections)
        </label>
        <textarea
          id="curReviewRemarks"
          className="form-control mb-3"
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Specify corrections required or verification remarks"
        />
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-success"
            disabled={busy || !detailsVerified || !docsVerified}
            onClick={() => submitDecision('approve')}
          >
            Approve for Customs Submission
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={busy}
            onClick={() => submitDecision('correction')}
          >
            Request Correction
          </button>
        </div>
      </div>
    </div>
  );
}
