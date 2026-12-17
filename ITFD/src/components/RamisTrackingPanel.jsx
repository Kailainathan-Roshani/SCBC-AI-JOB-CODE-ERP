import React, { useState } from 'react';
import { CheckCircle2, Info, Send } from 'lucide-react';
import { APPLICATION_STATUS } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import {
  recordRamisCompletion,
  recordRamisSubmission,
} from '../services/itfdService';
import { formatDate, formatDateTime, getSafeActorLabel } from '../utils/formatters';

export default function RamisTrackingPanel({ application, onUpdated }) {
  const { user } = useAuth();
  const ramis = application?.ramisTracking || {};

  const [ramisReferenceNumber, setRamisReferenceNumber] = useState(
    ramis.ramisReferenceNumber || ''
  );
  const [ramisSubmissionDate, setRamisSubmissionDate] = useState(
    ramis.ramisSubmissionDate || ''
  );
  const [submissionNotes, setSubmissionNotes] = useState(
    ramis.submissionNotes || ''
  );

  const [completionDate, setCompletionDate] = useState(
    ramis.completionDate || ''
  );
  const [completionRemarks, setCompletionRemarks] = useState(
    ramis.completionRemarks || ''
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  if (!application) return null;

  const isReady = application.status === APPLICATION_STATUS.READY_FOR_RAMIS;
  const isSubmitted =
    application.status === APPLICATION_STATUS.SUBMITTED_TO_RAMIS;
  const isCompleted = application.status === APPLICATION_STATUS.COMPLETED;

  async function handleRecordSubmission(e) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      await recordRamisSubmission({
        applicationId: application.id,
        ramisReferenceNumber,
        ramisSubmissionDate,
        submissionNotes,
        user,
      });
      setSuccessMsg(
        'RAMIS submission details recorded. Status updated to Submitted to RAMIS.'
      );
      if (typeof onUpdated === 'function') onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRecordCompletion(e) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      await recordRamisCompletion({
        applicationId: application.id,
        completionDate,
        completionRemarks,
        user,
      });
      setSuccessMsg(
        'Completion details recorded. Application transitioned to Completed.'
      );
      if (typeof onUpdated === 'function') onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="itfd-card mb-3">
      <div className="itfd-card-header">
        <h3 className="itfd-card-title">
          <Send size={18} className="text-info" />
          <span>Manual RAMIS Tracking</span>
        </h3>
      </div>

      <div className="p-3">
        <div className="itfd-notice itfd-notice-cyan mb-3">
          <Info size={16} className="flex-shrink-0 mt-1" />
          <div className="small">
            Internal manual tracking only — ITFD does not integrate with an
            external RAMIS API or submit automated government tax filings.
          </div>
        </div>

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

        {!isReady && !isSubmitted && !isCompleted && (
          <div className="itfd-panel p-3 small itfd-text-secondary">
            RAMIS submission tracking becomes available once the application is
            approved and reaches{' '}
            <strong className="text-white">Ready for RAMIS Submission</strong>.
          </div>
        )}

        {isReady && (
          <form onSubmit={handleRecordSubmission}>
            <div className="row g-3">
              <div className="col-md-6">
                <label
                  htmlFor="ramis-ref"
                  className="form-label itfd-form-label"
                >
                  RAMIS Reference Number *
                </label>
                <input
                  id="ramis-ref"
                  type="text"
                  className="form-control itfd-input"
                  placeholder="Enter manual RAMIS tracking reference..."
                  value={ramisReferenceNumber}
                  onChange={(e) => setRamisReferenceNumber(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
              <div className="col-md-6">
                <label
                  htmlFor="ramis-date"
                  className="form-label itfd-form-label"
                >
                  RAMIS Submission Date *
                </label>
                <input
                  id="ramis-date"
                  type="date"
                  className="form-control itfd-input"
                  value={ramisSubmissionDate}
                  onChange={(e) => setRamisSubmissionDate(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
              <div className="col-12">
                <label
                  htmlFor="ramis-notes"
                  className="form-label itfd-form-label"
                >
                  Submission Notes
                </label>
                <textarea
                  id="ramis-notes"
                  rows={2}
                  className="form-control itfd-textarea"
                  placeholder="Optional submission remarks..."
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>
            <div className="mt-3 text-end">
              <button
                type="submit"
                className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
                disabled={saving}
              >
                <Send size={14} />
                <span>
                  {saving ? 'Recording...' : 'Record RAMIS Submission'}
                </span>
              </button>
            </div>
          </form>
        )}

        {(isSubmitted || isCompleted) && (
          <div className="itfd-panel p-3 mb-3">
            <div className="row g-2 small">
              <div className="col-md-4">
                <div className="itfd-text-secondary">RAMIS Reference Number</div>
                <div className="fw-bold itfd-mono text-info">
                  {ramis.ramisReferenceNumber || '—'}
                </div>
              </div>
              <div className="col-md-4">
                <div className="itfd-text-secondary">RAMIS Submission Date</div>
                <div className="fw-semibold">
                  {formatDate(ramis.ramisSubmissionDate)}
                </div>
              </div>
              <div className="col-md-4">
                <div className="itfd-text-secondary">Recorded By</div>
                <div>
                  {getSafeActorLabel(ramis.submittedByName || ramis.submittedBy)}{' '}
                  ({formatDateTime(ramis.submittedAt)})
                </div>
              </div>
              {ramis.submissionNotes && (
                <div className="col-12 mt-2">
                  <div className="itfd-text-secondary">Submission Notes</div>
                  <div>{ramis.submissionNotes}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {isSubmitted && (
          <form onSubmit={handleRecordCompletion}>
            <div className="row g-3">
              <div className="col-md-5">
                <label
                  htmlFor="ramis-complete-date"
                  className="form-label itfd-form-label"
                >
                  Completion Date *
                </label>
                <input
                  id="ramis-complete-date"
                  type="date"
                  className="form-control itfd-input"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
              <div className="col-md-7">
                <label
                  htmlFor="ramis-complete-remarks"
                  className="form-label itfd-form-label"
                >
                  Completion Remarks *
                </label>
                <input
                  id="ramis-complete-remarks"
                  type="text"
                  className="form-control itfd-input"
                  placeholder="Enter RAMIS confirmation / completion summary..."
                  value={completionRemarks}
                  onChange={(e) => setCompletionRemarks(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
            </div>
            <div className="mt-3 text-end">
              <button
                type="submit"
                className="btn btn-sm btn-itfd-emerald d-inline-flex align-items-center gap-1"
                disabled={saving}
              >
                <CheckCircle2 size={14} />
                <span>
                  {saving ? 'Completing...' : 'Mark Application Completed'}
                </span>
              </button>
            </div>
          </form>
        )}

        {isCompleted && (
          <div className="itfd-panel p-3 border-success">
            <div className="row g-2 small">
              <div className="col-md-4">
                <div className="itfd-text-secondary">Completion Date</div>
                <div className="fw-bold text-success">
                  {formatDate(ramis.completionDate)}
                </div>
              </div>
              <div className="col-md-8">
                <div className="itfd-text-secondary">Completed By</div>
                <div>
                  {getSafeActorLabel(ramis.completedByName || ramis.completedBy)}{' '}
                  ({formatDateTime(ramis.completedAt)})
                </div>
              </div>
              <div className="col-12 mt-1">
                <div className="itfd-text-secondary">Completion Remarks</div>
                <div>{ramis.completionRemarks || '—'}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
