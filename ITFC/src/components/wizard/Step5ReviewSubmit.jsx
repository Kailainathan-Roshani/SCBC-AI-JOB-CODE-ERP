import React from 'react';
import { CheckCircle2, AlertCircle, Edit3 } from 'lucide-react';
import { CATEGORY_CONFIG } from '../../constants/categories';
import { DOCUMENT_CHECKLIST_ITEMS } from '../../constants/documents';
import { APPLICATION_STATUSES } from '../../constants/statuses';
import { formatCurrency } from '../../utils/formatters';
import { validateAllSteps } from '../../utils/validation';

export default function Step5ReviewSubmit({
  formData,
  isCorrectionMode = false,
  resubmissionNote = '',
  onResubmissionNoteChange,
  onJumpToStep,
}) {
  const validation = validateAllSteps(formData);
  const categoryCfg = formData.taxpayerCategory
    ? CATEGORY_CONFIG[formData.taxpayerCategory]
    : null;
  const income = formData.incomeDetails || {};
  const docs = formData.supportingDocuments || {};
  const payment = formData.payment || {};

  return (
    <div className="d-flex flex-column gap-3">
      {isCorrectionMode && formData.reviewInfo?.correctionRemarks && (
        <div className="scbc-notice scbc-notice-warning" role="alert">
          <div className="fw-semibold">Admin Correction Remarks</div>
          <div className="small mt-1">{formData.reviewInfo.correctionRemarks}</div>
        </div>
      )}

      {!validation.isValid && (
        <div className="scbc-notice scbc-notice-danger" role="alert">
          <div className="d-flex align-items-start gap-2">
            <AlertCircle size={18} className="mt-1 flex-shrink-0" />
            <div>
              <div className="fw-semibold">
                Incomplete Required Details Detected
              </div>
              <div className="small mt-1">
                Resolve highlighted steps below before submitting. You can still
                save this record as a Draft if it is a new/draft application.
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                {[1, 2, 3, 4].map((stepNum) => {
                  const stepErrs = validation.byStep[stepNum];
                  const count = Object.keys(stepErrs).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={stepNum}
                      type="button"
                      className="btn btn-sm btn-outline-light"
                      onClick={() => onJumpToStep?.(stepNum)}
                    >
                      Fix Step {stepNum} ({count} issue{count > 1 ? 's' : ''})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div className="d-flex align-items-center gap-2">
            <CheckCircle2 size={18} className="text-scbc-emerald" />
            <h2 className="h6 mb-0 fw-bold">
              Step 5 — Complete Application Summary
            </h2>
          </div>
          <span className="small text-scbc-muted">
            Verify all details prior to submission
          </span>
        </div>

        <div className="scbc-panel-body d-flex flex-column gap-4">
          {/* Step 1 Summary */}
          <section className="scbc-panel-secondary p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="h6 fw-bold mb-0 text-scbc-cyan">
                1. Client Basic Details
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep?.(1)}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
            </div>
            <div className="row g-2 small">
              <div className="col-md-4">
                <span className="text-scbc-muted">Full Name:</span>{' '}
                <strong>{formData.fullName || '—'}</strong>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">NIC:</span>{' '}
                <strong className="font-mono">{formData.nic || '—'}</strong>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">Assessment Year:</span>{' '}
                <strong className="font-mono">
                  {formData.assessmentYear || '—'}
                </strong>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">Primary Phone:</span>{' '}
                <span>{formData.phone || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">Email:</span>{' '}
                <span>{formData.email || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="text-scbc-muted">TIN:</span>{' '}
                <span className="font-mono">{formData.tinNumber || '—'}</span>
              </div>
              <div className="col-12">
                <span className="text-scbc-muted">Address:</span>{' '}
                <span>{formData.address || '—'}</span>
              </div>
            </div>
          </section>

          {/* Step 2 Summary */}
          <section className="scbc-panel-secondary p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="h6 fw-bold mb-0 text-scbc-cyan">
                2. Taxpayer Category &amp; Income ({formData.taxpayerCategory || 'Not Selected'})
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep?.(2)}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
            </div>
            {categoryCfg ? (
              <div className="row g-2 small">
                {categoryCfg.fields.map((field) => {
                  const val = income[field.name];
                  let displayVal = '—';
                  if (field.type === 'checkbox') {
                    displayVal = val ? 'Confirmed (Yes)' : 'Not Confirmed';
                  } else if (field.type === 'number') {
                    displayVal = formatCurrency(val);
                  } else {
                    displayVal = val || '—';
                  }
                  return (
                    <div key={field.name} className="col-md-6">
                      <span className="text-scbc-muted">{field.label}:</span>{' '}
                      <strong>{displayVal}</strong>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="small text-danger">No taxpayer category selected.</div>
            )}
          </section>

          {/* Step 3 Summary */}
          <section className="scbc-panel-secondary p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="h6 fw-bold mb-0 text-scbc-cyan">
                3. Supporting Documents Checklist (Storage Disabled)
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep?.(3)}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
            </div>
            <div className="row g-2 small">
              {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
                const entry = docs[item.key] || {};
                return (
                  <div key={item.key} className="col-md-6">
                    <span className="text-scbc-muted">{item.label}:</span>{' '}
                    <strong>{entry.status || 'Not Provided'}</strong>
                    {entry.referenceNote && (
                      <span className="text-scbc-muted">
                        {' '}
                        ({entry.referenceNote})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Step 4 Summary */}
          <section className="scbc-panel-secondary p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="h6 fw-bold mb-0 text-scbc-cyan">
                4. Fee &amp; Payment Information
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep?.(4)}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
            </div>
            <div className="row g-2 small">
              <div className="col-md-3">
                <span className="text-scbc-muted">Status:</span>{' '}
                <strong>{payment.paymentStatus || 'Unpaid'}</strong>
              </div>
              <div className="col-md-3">
                <span className="text-scbc-muted">Fee Amount:</span>{' '}
                <strong className="font-mono">
                  {formatCurrency(payment.feeAmount || 0)}
                </strong>
              </div>
              <div className="col-md-3">
                <span className="text-scbc-muted">Paid Amount:</span>{' '}
                <strong className="font-mono">
                  {formatCurrency(payment.paidAmount || 0)}
                </strong>
              </div>
              <div className="col-md-3">
                <span className="text-scbc-muted">Method / Receipt:</span>{' '}
                <span>
                  {payment.paymentMethod || 'N/A'}{' '}
                  {payment.receiptNumber ? `(${payment.receiptNumber})` : ''}
                </span>
              </div>
            </div>
          </section>

          {(isCorrectionMode ||
            formData.status === APPLICATION_STATUSES.CORRECTION_REQUIRED) && (
            <div>
              <label className="form-label" htmlFor="resubmission-note">
                Correction Summary / Resubmission Note
              </label>
              <textarea
                id="resubmission-note"
                rows="2"
                className="form-control"
                placeholder="Describe the corrections completed for admin re-verification"
                value={resubmissionNote}
                onChange={(e) => onResubmissionNoteChange?.(e.target.value)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
