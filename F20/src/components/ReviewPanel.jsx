import { useState } from 'react';
import { completeApplication, reviewApplication, startReview } from '../services/f20Service.js';
import { canAdminReview, canCompleteApplication, canStartReview } from '../utils/workflow.js';

export default function ReviewPanel({ app, user }) {
  const [infoVerified, setInfoVerified] = useState(false);
  const [docsVerified, setDocsVerified] = useState(false);
  const [comments, setComments] = useState('');
  const [completionNote, setCompletionNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const showStart = canStartReview(app, user);
  const showReview = canAdminReview(app, user);
  const showComplete = canCompleteApplication(app, user);
  if (!showStart && !showReview && !showComplete) return null;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (showComplete) {
    return (
      <div className="card border-success mb-3">
        <div className="card-header bg-success-subtle"><strong>Completion &amp; Record Management (Admin / Senior Officer)</strong></div>
        <div className="card-body">
          {error && <div className="alert alert-danger py-2">{error}</div>}
          <label htmlFor="f20CompletionNote" className="form-label">Completion Note (optional)</label>
          <textarea
            id="f20CompletionNote"
            className="form-control mb-3"
            rows={2}
            value={completionNote}
            onChange={(e) => setCompletionNote(e.target.value)}
            placeholder="Record completion confirmation or archive note"
          />
          <button
            type="button"
            className="btn btn-success"
            disabled={busy}
            onClick={() => run(() => completeApplication(app, user, completionNote))}
          >
            {busy ? 'Updating...' : 'Mark as Completed'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-warning mb-3">
      <div className="card-header bg-warning-subtle d-flex justify-content-between align-items-center flex-wrap gap-2">
        <strong>Administrative Review &amp; Verification</strong>
        {showStart && (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy}
            onClick={() => run(() => startReview(app, user))}
          >
            Start Review (Move to Under Review)
          </button>
        )}
      </div>
      <div className="card-body">
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <div className="form-check">
          <input
            id="f20ChkInfo"
            type="checkbox"
            className="form-check-input"
            checked={infoVerified}
            onChange={(e) => setInfoVerified(e.target.checked)}
          />
          <label htmlFor="f20ChkInfo" className="form-check-label">
            I have verified the client information and F20 operational details
          </label>
        </div>
        <div className="form-check mb-3">
          <input
            id="f20ChkDocs"
            type="checkbox"
            className="form-check-input"
            checked={docsVerified}
            onChange={(e) => setDocsVerified(e.target.checked)}
          />
          <label htmlFor="f20ChkDocs" className="form-check-label">
            I have verified all uploaded supporting documents
          </label>
        </div>
        <label htmlFor="f20ReviewComments" className="form-label">
          Review Comments (mandatory when requesting corrections or rejecting)
        </label>
        <textarea
          id="f20ReviewComments"
          className="form-control mb-3"
          rows={3}
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Specify missing information, document issues, or approval notes"
        />
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-success"
            disabled={busy || !infoVerified || !docsVerified}
            onClick={() => run(() => reviewApplication(app, user, 'approve', comments))}
          >
            Approve Application
          </button>
          <button
            type="button"
            className="btn btn-outline-warning"
            disabled={busy}
            onClick={() => run(() => reviewApplication(app, user, 'correction', comments))}
          >
            Return for Correction
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={busy}
            onClick={() => run(() => reviewApplication(app, user, 'reject', comments))}
          >
            Reject Application
          </button>
        </div>
      </div>
    </div>
  );
}
