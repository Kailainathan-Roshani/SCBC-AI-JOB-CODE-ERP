import React, { useEffect, useState } from 'react';
import { Send, CheckCircle2, Info } from 'lucide-react';
import { APPLICATION_STATUSES } from '../constants/statuses';
import { formatIsoDateInput } from '../utils/formatters';
import {
  validateCompletion,
  validateRamisSubmission,
} from '../utils/validation';

export default function RamisTrackingPanel({
  application,
  onRecordRamis,
  onCompleteApplication,
  submitting = false,
}) {
  const ramis = application.ramisTracking || {};
  const [ramisReferenceNumber, setRamisReferenceNumber] = useState(
    ramis.ramisReferenceNumber || ''
  );
  const [submissionDate, setSubmissionDate] = useState(
    ramis.submissionDate || formatIsoDateInput(new Date())
  );
  const [submissionNotes, setSubmissionNotes] = useState(
    ramis.submissionNotes || ''
  );

  const [completionDate, setCompletionDate] = useState(
    ramis.completionDate || formatIsoDateInput(new Date())
  );
  const [completionDetails, setCompletionDetails] = useState(
    ramis.completionDetails || ''
  );
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const r = application.ramisTracking || {};
    setRamisReferenceNumber(r.ramisReferenceNumber || '');
    setSubmissionDate(r.submissionDate || formatIsoDateInput(new Date()));
    setSubmissionNotes(r.submissionNotes || '');
    setCompletionDate(r.completionDate || formatIsoDateInput(new Date()));
    setCompletionDetails(r.completionDetails || '');
    setErrors({});
  }, [application]);

  const isReady = application.status === APPLICATION_STATUSES.READY_FOR_RAMIS;
  const isSubmitted =
    application.status === APPLICATION_STATUSES.SUBMITTED_TO_RAMIS;
  const isCompleted = application.status === APPLICATION_STATUSES.COMPLETED;

  const handleRamisSubmit = async (e) => {
    e.preventDefault();
    const errs = validateRamisSubmission({
      ramisReferenceNumber,
      submissionDate,
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onRecordRamis?.({
      ramisReferenceNumber,
      submissionDate,
      submissionNotes,
    });
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    const errs = validateCompletion({
      completionDate,
      completionDetails,
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onCompleteApplication?.({
      completionDate,
      completionDetails,
    });
  };

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <Send size={18} className="text-scbc-cyan" />
          <h3 className="h6 mb-0 fw-bold">RAMIS Tracking &amp; Completion</h3>
        </div>
        <span className="small text-scbc-muted">
          Manual staff entry log (no external RAMIS API)
        </span>
      </div>

      <div className="scbc-panel-body">
        <div className="scbc-notice scbc-notice-info mb-3">
          <div className="d-flex align-items-start gap-2">
            <Info size={16} className="mt-1 flex-shrink-0" />
            <div className="small">
              This panel records RAMIS reference and completion details entered
              by authorized users after filing in RAMIS. No automated external
              RAMIS API call is performed.
            </div>
          </div>
        </div>

        {(ramis.ramisReferenceNumber || isSubmitted || isCompleted) && (
          <div className="scbc-panel-secondary p-3 mb-3">
            <div className="row g-2 small">
              <div className="col-md-4">
                <span className="text-scbc-muted">RAMIS Reference No.:</span>{' '}
                <strong className="font-mono text-scbc-cyan">
                  {ramis.ramisReferenceNumber || '—'}
                </strong>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">Submission Date:</span>{' '}
                <strong className="font-mono">
                  {ramis.submissionDate || '—'}
                </strong>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">Submitted By:</span>{' '}
                <span>{ramis.submittedBy?.displayName || '—'}</span>
              </div>
              {ramis.submissionNotes && (
                <div className="col-12">
                  <span className="text-scbc-muted">Submission Notes:</span>{' '}
                  <span>{ramis.submissionNotes}</span>
                </div>
              )}
              {isCompleted && (
                <>
                  <div className="col-md-4">
                    <span className="text-scbc-muted">Completion Date:</span>{' '}
                    <strong className="font-mono text-scbc-emerald">
                      {ramis.completionDate || '—'}
                    </strong>
                  </div>
                  <div className="col-md-8">
                    <span className="text-scbc-muted">Completion Details:</span>{' '}
                    <span>{ramis.completionDetails || '—'}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {isReady && (
          <form onSubmit={handleRamisSubmit} className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="ramis-ref-no">
                RAMIS Reference Number <span className="text-danger">*</span>
              </label>
              <input
                id="ramis-ref-no"
                type="text"
                className={`form-control font-mono ${
                  errors.ramisReferenceNumber ? 'is-invalid' : ''
                }`}
                placeholder="Enter official RAMIS acknowledgement/ref no."
                value={ramisReferenceNumber}
                onChange={(e) => setRamisReferenceNumber(e.target.value)}
              />
              {errors.ramisReferenceNumber && (
                <div className="invalid-feedback">
                  {errors.ramisReferenceNumber}
                </div>
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="ramis-sub-date">
                RAMIS Submission Date <span className="text-danger">*</span>
              </label>
              <input
                id="ramis-sub-date"
                type="date"
                className={`form-control ${
                  errors.submissionDate ? 'is-invalid' : ''
                }`}
                value={submissionDate}
                onChange={(e) => setSubmissionDate(e.target.value)}
              />
              {errors.submissionDate && (
                <div className="invalid-feedback">{errors.submissionDate}</div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="ramis-sub-notes">
                Submission Notes
              </label>
              <textarea
                id="ramis-sub-notes"
                rows="2"
                className="form-control"
                placeholder="Optional filing remarks or acknowledgement details"
                value={submissionNotes}
                onChange={(e) => setSubmissionNotes(e.target.value)}
              />
            </div>

            <div className="col-12 d-flex justify-content-end">
              <button
                type="submit"
                className="btn btn-sm btn-scbc-cyan d-inline-flex align-items-center gap-1"
                disabled={submitting}
              >
                <Send size={14} />
                <span>
                  {submitting ? 'Saving...' : 'Mark Submitted to RAMIS'}
                </span>
              </button>
            </div>
          </form>
        )}

        {isSubmitted && (
          <form onSubmit={handleCompleteSubmit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="ramis-comp-date">
                Completion Date <span className="text-danger">*</span>
              </label>
              <input
                id="ramis-comp-date"
                type="date"
                className={`form-control ${
                  errors.completionDate ? 'is-invalid' : ''
                }`}
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
              />
              {errors.completionDate && (
                <div className="invalid-feedback">{errors.completionDate}</div>
              )}
            </div>

            <div className="col-md-8">
              <label className="form-label" htmlFor="ramis-comp-details">
                Completion Details <span className="text-danger">*</span>
              </label>
              <input
                id="ramis-comp-details"
                type="text"
                className={`form-control ${
                  errors.completionDetails ? 'is-invalid' : ''
                }`}
                placeholder="e.g. TIN/ITFC file issued and handed over to client"
                value={completionDetails}
                onChange={(e) => setCompletionDetails(e.target.value)}
              />
              {errors.completionDetails && (
                <div className="invalid-feedback">
                  {errors.completionDetails}
                </div>
              )}
            </div>

            <div className="col-12 d-flex justify-content-end">
              <button
                type="submit"
                className="btn btn-sm btn-scbc-emerald d-inline-flex align-items-center gap-1"
                disabled={submitting}
              >
                <CheckCircle2 size={14} />
                <span>{submitting ? 'Saving...' : 'Mark Completed'}</span>
              </button>
            </div>
          </form>
        )}

        {!isReady && !isSubmitted && !isCompleted && (
          <div className="small text-scbc-muted">
            RAMIS submission entry unlocks after admin verification approves this
            application (<code>Ready for RAMIS Submission</code>).
          </div>
        )}
      </div>
    </div>
  );
}
