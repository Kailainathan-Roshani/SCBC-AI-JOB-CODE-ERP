import React, { useState } from 'react';
import { CTR_ROLES, CTR_STATUS } from '../constants';
import { ctrService } from '../services/ctrService';
import Field from './Field';

export default function AdminReviewPanel({ application, actor, onReviewed }) {
  const [remarks, setRemarks] = useState('');
  const [busyDecision, setBusyDecision] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  if (actor?.role !== CTR_ROLES.ADMIN) {
    return null;
  }

  const canReview =
    application?.status === CTR_STATUS.PENDING_VERIFICATION ||
    application?.status === CTR_STATUS.RESUBMITTED;

  const canReturnFromVerified = application?.status === CTR_STATUS.VERIFIED;

  if (!canReview && !canReturnFromVerified) {
    return null;
  }

  const handleDecision = async (decision) => {
    setErrorMsg(null);
    setBusyDecision(decision);
    try {
      const updated = await ctrService.reviewApplication(
        application.id,
        { decision, remarks },
        actor
      );
      setRemarks('');
      onReviewed?.(updated);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to record administrative review decision.');
    } finally {
      setBusyDecision(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      {errorMsg ? (
        <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
          {errorMsg}
        </div>
      ) : null}

      <Field
        label="Administrative Review Remarks"
        hint="Mandatory when returning for correction or rejecting an application."
      >
        <textarea
          rows={3}
          className="form-control ctr-textarea"
          placeholder="Enter verification notes, missing detail requests, or rejection reason..."
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </Field>

      <div className="d-flex flex-wrap gap-2">
        {canReview ? (
          <button
            type="button"
            className="btn ctr-btn-gold"
            disabled={Boolean(busyDecision)}
            onClick={() => handleDecision('verify')}
          >
            <i className="bi bi-check2-circle me-1" />
            {busyDecision === 'verify' ? 'Verifying...' : 'Verify & Approve for RAMIS'}
          </button>
        ) : null}

        <button
          type="button"
          className="btn ctr-btn-outline-gold"
          disabled={Boolean(busyDecision)}
          onClick={() => handleDecision('request_correction')}
        >
          <i className="bi bi-arrow-return-left me-1" />
          {busyDecision === 'request_correction' ? 'Returning...' : 'Return for Correction'}
        </button>

        {canReview ? (
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={Boolean(busyDecision)}
            onClick={() => handleDecision('reject')}
          >
            <i className="bi bi-x-octagon me-1" />
            {busyDecision === 'reject' ? 'Rejecting...' : 'Reject Application'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
