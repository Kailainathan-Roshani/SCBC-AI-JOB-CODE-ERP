import { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { DOCUMENT_STATUS } from '../constants/dfmConstants.js';
import { validateCorrectionRemarks } from '../utils/workflow.js';

export default function AdminReviewPanel({
  record,
  integrityValid,
  integrityMismatches = [],
  busy,
  onVerify,
  onRequestCorrection,
}) {
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  const docsMissing = record?.documentStatus !== DOCUMENT_STATUS.COMPLETE;

  const handleVerifyClick = () => {
    setError('');
    if (!integrityValid) {
      setError('Cannot verify until the stored financial summary matches the transaction ledger.');
      return;
    }
    onVerify(remarks.trim());
  };

  const handleCorrectionClick = () => {
    const check = validateCorrectionRemarks(remarks);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError('');
    onRequestCorrection(check.value);
  };

  return (
    <div className="scbc-panel mb-4 scbc-no-print">
      <div className="scbc-panel-header">
        <div>
          <h6 className="mb-0 fw-semibold text-white">Administrative Review</h6>
          <div className="small text-secondary">
            Verify ledger accuracy against stored transactions or request corrections with remarks.
          </div>
        </div>
      </div>

      <div className="scbc-panel-body">
        {!integrityValid && (
          <div className="scbc-alert-danger p-3 mb-3 small">
            <div className="fw-semibold d-flex align-items-center gap-2 mb-1">
              <AlertTriangle size={16} />
              <span>Financial Summary Integrity Check Failed</span>
            </div>
            <ul className="mb-0 ps-3">
              {integrityMismatches.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {docsMissing && (
          <div className="scbc-alert-warning p-3 mb-3 small d-flex align-items-start gap-2">
            <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
            <div>
              <div className="fw-semibold">Document Status: {record?.documentStatus || DOCUMENT_STATUS.PENDING}</div>
              <div>
                One or more supporting document categories have not yet been uploaded. Confirm SOP requirements
                before verifying this record.
              </div>
            </div>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="admin-review-remarks" className="form-label">
            Review / Correction Remarks
            <span className="text-secondary fw-normal ms-1">(mandatory when requesting corrections)</span>
          </label>
          <textarea
            id="admin-review-remarks"
            rows={3}
            className={`form-control ${error ? 'is-invalid' : ''}`}
            placeholder="Enter verification notes or specific correction instructions for staff..."
            value={remarks}
            onChange={(e) => {
              setRemarks(e.target.value);
              if (error) setError('');
            }}
            disabled={busy}
          />
          {error && <div className="invalid-feedback d-block">{error}</div>}
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-scbc-emerald d-inline-flex align-items-center gap-2"
            onClick={handleVerifyClick}
            disabled={busy || !integrityValid}
          >
            <CheckCircle2 size={16} />
            <span>{busy ? 'Processing...' : 'Verify Record'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
            onClick={handleCorrectionClick}
            disabled={busy}
          >
            <RotateCcw size={16} />
            <span>Request Correction</span>
          </button>
        </div>
      </div>
    </div>
  );
}
