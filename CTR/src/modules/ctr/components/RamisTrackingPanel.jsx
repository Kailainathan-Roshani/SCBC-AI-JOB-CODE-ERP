import React, { useEffect, useState } from 'react';
import { CTR_ROLES, CTR_STATUS } from '../constants';
import { ctrService } from '../services/ctrService';
import { formatDate } from '../utils/format';
import Field from './Field';

export default function RamisTrackingPanel({ application, actor, onUpdated }) {
  const isAdmin = actor?.role === CTR_ROLES.ADMIN;
  const status = application?.status;

  const [ramisForm, setRamisForm] = useState({
    ramisReference: application?.ramisTracking?.ramisReference || '',
    submittedDate: application?.ramisTracking?.submittedDate || '',
    irdOffice: application?.ramisTracking?.irdOffice || '',
    officerNotes: application?.ramisTracking?.officerNotes || '',
  });

  const [tinForm, setTinForm] = useState({
    tinNumber: application?.corporateTin?.tinNumber || '',
    issuedDate: application?.corporateTin?.issuedDate || '',
    taxTypeEffectiveDate: application?.corporateTin?.taxTypeEffectiveDate || '',
    certificateNotes: application?.corporateTin?.certificateNotes || '',
  });

  const [completionNotes, setCompletionNotes] = useState(
    application?.completion?.completionNotes || ''
  );

  const [busyAction, setBusyAction] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setRamisForm({
      ramisReference: application?.ramisTracking?.ramisReference || '',
      submittedDate: application?.ramisTracking?.submittedDate || '',
      irdOffice: application?.ramisTracking?.irdOffice || '',
      officerNotes: application?.ramisTracking?.officerNotes || '',
    });
    setTinForm({
      tinNumber: application?.corporateTin?.tinNumber || '',
      issuedDate: application?.corporateTin?.issuedDate || '',
      taxTypeEffectiveDate: application?.corporateTin?.taxTypeEffectiveDate || '',
      certificateNotes: application?.corporateTin?.certificateNotes || '',
    });
    setCompletionNotes(application?.completion?.completionNotes || '');
  }, [application]);

  const handleRamisSubmit = async (e) => {
    e.preventDefault();
    setBusyAction('ramis');
    setFeedback(null);
    try {
      const updated = await ctrService.recordRamisSubmission(application.id, ramisForm, actor);
      setFeedback({ type: 'success', message: 'RAMIS submission recorded.' });
      onUpdated?.(updated);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to record RAMIS submission.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTinSubmit = async (e) => {
    e.preventDefault();
    setBusyAction('tin');
    setFeedback(null);
    try {
      const updated = await ctrService.recordCorporateTin(application.id, tinForm, actor);
      setFeedback({ type: 'success', message: 'Corporate TIN recorded.' });
      onUpdated?.(updated);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to record Corporate TIN.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleComplete = async () => {
    setBusyAction('complete');
    setFeedback(null);
    try {
      const updated = await ctrService.completeApplication(
        application.id,
        { completionNotes },
        actor
      );
      setFeedback({ type: 'success', message: 'CTR application marked Completed.' });
      onUpdated?.(updated);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to complete application.' });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      {feedback ? (
        <div
          className={`alert py-2 px-3 small mb-0 ${
            feedback.type === 'success' ? 'alert-success' : 'alert-danger'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="row g-3">
        <div className="col-md-6">
          <div className="ctr-card-subtle h-100">
            <div className="fw-bold text-white mb-2">
              <i className="bi bi-send-check text-warning me-2" />
              RAMIS Submission Details
            </div>
            {application?.ramisTracking?.ramisReference ? (
              <div className="d-flex flex-column gap-1 small">
                <div>
                  <span style={{ color: '#9fb2cc' }}>RAMIS Reference:</span>{' '}
                  <strong className="text-white">{application.ramisTracking.ramisReference}</strong>
                </div>
                <div>
                  <span style={{ color: '#9fb2cc' }}>Submitted Date:</span>{' '}
                  <span className="text-white">
                    {formatDate(application.ramisTracking.submittedDate)}
                  </span>
                </div>
                {application.ramisTracking.irdOffice ? (
                  <div>
                    <span style={{ color: '#9fb2cc' }}>IRD Office:</span>{' '}
                    <span className="text-white">{application.ramisTracking.irdOffice}</span>
                  </div>
                ) : null}
                {application.ramisTracking.officerNotes ? (
                  <div className="mt-1" style={{ color: '#cbd5e1' }}>
                    {application.ramisTracking.officerNotes}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="small" style={{ color: '#9fb2cc' }}>
                Pending administrative verification before RAMIS filing.
              </div>
            )}
          </div>
        </div>

        <div className="col-md-6">
          <div className="ctr-card-subtle h-100">
            <div className="fw-bold text-white mb-2">
              <i className="bi bi-award text-warning me-2" />
              Corporate TIN Registration
            </div>
            {application?.corporateTin?.tinNumber ? (
              <div className="d-flex flex-column gap-1 small">
                <div>
                  <span style={{ color: '#9fb2cc' }}>Corporate TIN:</span>{' '}
                  <strong className="fs-6" style={{ color: 'var(--ctr-gold-bright)' }}>
                    {application.corporateTin.tinNumber}
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#9fb2cc' }}>Issued Date:</span>{' '}
                  <span className="text-white">
                    {formatDate(application.corporateTin.issuedDate)}
                  </span>
                </div>
                {application.corporateTin.taxTypeEffectiveDate ? (
                  <div>
                    <span style={{ color: '#9fb2cc' }}>Tax Effective Date:</span>{' '}
                    <span className="text-white">
                      {formatDate(application.corporateTin.taxTypeEffectiveDate)}
                    </span>
                  </div>
                ) : null}
                {application.corporateTin.certificateNotes ? (
                  <div className="mt-1" style={{ color: '#cbd5e1' }}>
                    {application.corporateTin.certificateNotes}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="small" style={{ color: '#9fb2cc' }}>
                Corporate TIN has not been issued/recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {isAdmin && status === CTR_STATUS.VERIFIED ? (
        <form onSubmit={handleRamisSubmit} className="ctr-card-subtle">
          <h4 className="h6 fw-bold text-white mb-3">Record RAMIS Portal Submission</h4>
          <div className="row g-3">
            <div className="col-md-4">
              <Field label="RAMIS Submission Reference" required>
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="e.g. RAMIS-CT-2026-1092"
                  value={ramisForm.ramisReference}
                  onChange={(e) =>
                    setRamisForm((prev) => ({ ...prev, ramisReference: e.target.value }))
                  }
                />
              </Field>
            </div>
            <div className="col-md-4">
              <Field label="RAMIS Submitted Date" required>
                <input
                  type="date"
                  className="form-control ctr-input"
                  value={ramisForm.submittedDate}
                  onChange={(e) =>
                    setRamisForm((prev) => ({ ...prev, submittedDate: e.target.value }))
                  }
                />
              </Field>
            </div>
            <div className="col-md-4">
              <Field label="IRD Regional / Metro Office">
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="e.g. Head Office - Colombo 02"
                  value={ramisForm.irdOffice}
                  onChange={(e) => setRamisForm((prev) => ({ ...prev, irdOffice: e.target.value }))}
                />
              </Field>
            </div>
            <div className="col-12">
              <Field label="Filing Notes">
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="Optional RAMIS acknowledgment details"
                  value={ramisForm.officerNotes}
                  onChange={(e) =>
                    setRamisForm((prev) => ({ ...prev, officerNotes: e.target.value }))
                  }
                />
              </Field>
            </div>
          </div>
          <div className="mt-3 d-flex justify-content-end">
            <button type="submit" className="btn ctr-btn-gold" disabled={busyAction === 'ramis'}>
              {busyAction === 'ramis' ? 'Recording...' : 'Mark RAMIS Submitted'}
            </button>
          </div>
        </form>
      ) : null}

      {isAdmin && status === CTR_STATUS.RAMIS_SUBMITTED ? (
        <form onSubmit={handleTinSubmit} className="ctr-card-subtle">
          <h4 className="h6 fw-bold text-white mb-3">Record Issued Corporate TIN</h4>
          <div className="row g-3">
            <div className="col-md-4">
              <Field label="Corporate TIN Number" required>
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="e.g. 123456789"
                  value={tinForm.tinNumber}
                  onChange={(e) => setTinForm((prev) => ({ ...prev, tinNumber: e.target.value }))}
                />
              </Field>
            </div>
            <div className="col-md-4">
              <Field label="TIN Issue Date" required>
                <input
                  type="date"
                  className="form-control ctr-input"
                  value={tinForm.issuedDate}
                  onChange={(e) => setTinForm((prev) => ({ ...prev, issuedDate: e.target.value }))}
                />
              </Field>
            </div>
            <div className="col-md-4">
              <Field label="Corporate Tax Effective Date">
                <input
                  type="date"
                  className="form-control ctr-input"
                  value={tinForm.taxTypeEffectiveDate}
                  onChange={(e) =>
                    setTinForm((prev) => ({ ...prev, taxTypeEffectiveDate: e.target.value }))
                  }
                />
              </Field>
            </div>
            <div className="col-12">
              <Field label="Certificate / IRD Notes">
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="Optional TIN certificate confirmation notes"
                  value={tinForm.certificateNotes}
                  onChange={(e) =>
                    setTinForm((prev) => ({ ...prev, certificateNotes: e.target.value }))
                  }
                />
              </Field>
            </div>
          </div>
          <div className="mt-3 d-flex justify-content-end">
            <button type="submit" className="btn ctr-btn-gold" disabled={busyAction === 'tin'}>
              {busyAction === 'tin' ? 'Saving...' : 'Record Corporate TIN'}
            </button>
          </div>
        </form>
      ) : null}

      {isAdmin && status === CTR_STATUS.TIN_RECORDED ? (
        <div className="ctr-card-subtle">
          <h4 className="h6 fw-bold text-white mb-3">Finalize &amp; Complete CTR Application</h4>
          <Field label="Completion Remarks">
            <input
              type="text"
              className="form-control ctr-input"
              placeholder="Optional handover / closing remarks"
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
            />
          </Field>
          <div className="mt-3 d-flex justify-content-end">
            <button
              type="button"
              className="btn ctr-btn-gold"
              disabled={busyAction === 'complete'}
              onClick={handleComplete}
            >
              <i className="bi bi-check-all me-1" />
              {busyAction === 'complete' ? 'Completing...' : 'Complete Application'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
