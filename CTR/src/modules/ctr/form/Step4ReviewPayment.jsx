import React from 'react';
import {
  CTR_DOCUMENT_STATUS,
  CTR_ENTITY_TYPES,
  CTR_PAYMENT_METHODS,
} from '../constants';
import Field from '../components/Field';
import { DocumentStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency } from '../utils/format';

export default function Step4ReviewPayment({
  application,
  errors = {},
  onFieldChange,
  disabled = false,
  canUseDevDummyBypass = false,
  devDummyBypass = false,
  onToggleDevDummyBypass = null,
}) {
  const company = application?.company || {};
  const directors = Array.isArray(application?.directors) ? application.directors : [];
  const fees = application?.fees || {};
  const payment = application?.payment || {};
  const documentSummary = application?.documentSummary || {};

  const entityLabel =
    CTR_ENTITY_TYPES.find((t) => t.value === company.entityType)?.label || company.entityType;
  const docsComplete = documentSummary.status === CTR_DOCUMENT_STATUS.COMPLETE;

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h3 className="h6 fw-bold text-white mb-1">Fee Calculation, Payment &amp; Final Review</h3>
        <div className="small" style={{ color: '#9fb2cc' }}>
          Review all Corporate Tax Registration details, verify fee calculation, record any received
          payment, and submit for verification.
        </div>
      </div>

      {/* Application Summary Snapshot */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="ctr-card-subtle h-100">
            <div className="fw-bold mb-2" style={{ color: 'var(--ctr-gold-bright)' }}>
              Company Snapshot
            </div>
            <div className="d-flex flex-column gap-1 small">
              <div>
                <span style={{ color: '#9fb2cc' }}>Company:</span>{' '}
                <strong className="text-white">{company.name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#9fb2cc' }}>Registration No.:</span>{' '}
                <span className="text-white">{company.registrationNumber || '—'}</span>
              </div>
              <div>
                <span style={{ color: '#9fb2cc' }}>Entity Type:</span>{' '}
                <span className="text-white">{entityLabel || '—'}</span>
              </div>
              <div>
                <span style={{ color: '#9fb2cc' }}>Contact:</span>{' '}
                <span className="text-white">
                  {company.contactPersonName || '—'}
                  {company.phone ? ` (${company.phone})` : ''}
                </span>
              </div>
              <div>
                <span style={{ color: '#9fb2cc' }}>Directors Listed:</span>{' '}
                <span className="text-white">{directors.length}</span>
              </div>
              <div className="mt-2 d-flex align-items-center gap-2">
                <span style={{ color: '#9fb2cc' }}>Document Status:</span>
                <DocumentStatusBadge summary={documentSummary} />
              </div>
            </div>
          </div>
        </div>

        {/* Fee Breakdown */}
        <div className="col-lg-6">
          <div className="ctr-card-subtle h-100">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div className="fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                Fee Breakdown {fees.isProvisional ? '(Provisional Schedule)' : ''}
              </div>
              <PaymentStatusBadge status={payment.status} />
            </div>

            <div className="d-flex flex-column gap-2 small">
              {(fees.breakdown || []).map((row) => (
                <div key={row.key} className="d-flex justify-content-between">
                  <span style={{ color: '#cbd5e1' }}>{row.label}</span>
                  <span className="fw-semibold text-white">
                    {formatCurrency(row.amount, fees.currency || 'LKR')}
                  </span>
                </div>
              ))}
              <hr className="border-secondary border-opacity-25 my-1" />
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-bold text-white">Total Payable Fee</span>
                <span className="fs-5 fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                  {formatCurrency(fees.totalFee || 0, fees.currency || 'LKR')}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span style={{ color: '#9fb2cc' }}>Balance Due</span>
                <span className="fw-bold text-warning">
                  {formatCurrency(payment.balanceDue ?? fees.totalFee ?? 0, fees.currency || 'LKR')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fee Options & Payment Inputs */}
      <div className="ctr-card-subtle">
        <div className="fw-bold text-white mb-3">Fee Options &amp; Payment Tracking</div>
        <div className="row g-3">
          <div className="col-md-6">
            <div className="form-check mt-md-4">
              <input
                id="ctr-expedited"
                type="checkbox"
                className="form-check-input"
                checked={Boolean(fees.expeditedProcessing)}
                disabled={disabled}
                onChange={(e) => onFieldChange('fees.expeditedProcessing', e.target.checked)}
              />
              <label className="form-check-label text-white" htmlFor="ctr-expedited">
                Priority / Expedited Processing (+{formatCurrency(7500)})
              </label>
            </div>
          </div>

          <div className="col-md-6">
            <Field
              label={`Approved Discount / Adjustment (${fees.currency || 'LKR'})`}
              error={errors['fees.discount']}
              htmlFor="ctr-discount"
            >
              <input
                id="ctr-discount"
                type="number"
                min="0"
                step="0.01"
                className="form-control ctr-input"
                value={fees.discount ?? 0}
                disabled={disabled}
                onChange={(e) => onFieldChange('fees.discount', Number(e.target.value || 0))}
              />
            </Field>
          </div>

          <div className="col-md-4">
            <Field label="Payment Method" htmlFor="ctr-payment-method">
              <select
                id="ctr-payment-method"
                className="form-select ctr-select"
                value={payment.method || 'bank_transfer'}
                disabled={disabled}
                onChange={(e) => onFieldChange('payment.method', e.target.value)}
              >
                {CTR_PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="col-md-4">
            <Field
              label={`Amount Paid (${fees.currency || 'LKR'})`}
              error={errors['payment.amountPaid']}
              htmlFor="ctr-amount-paid"
            >
              <input
                id="ctr-amount-paid"
                type="number"
                min="0"
                step="0.01"
                className="form-control ctr-input"
                value={payment.amountPaid ?? 0}
                disabled={disabled}
                onChange={(e) => onFieldChange('payment.amountPaid', Number(e.target.value || 0))}
              />
            </Field>
          </div>

          <div className="col-md-4">
            <Field
              label="Receipt / Transaction Reference"
              error={errors['payment.receiptNumber']}
              htmlFor="ctr-receipt-no"
            >
              <input
                id="ctr-receipt-no"
                type="text"
                className="form-control ctr-input"
                placeholder="Required if amount paid > 0"
                value={payment.receiptNumber || ''}
                disabled={disabled}
                onChange={(e) => onFieldChange('payment.receiptNumber', e.target.value)}
              />
            </Field>
          </div>

          <div className="col-md-4">
            <Field label="Payment Date" htmlFor="ctr-payment-date">
              <input
                id="ctr-payment-date"
                type="date"
                className="form-control ctr-input"
                value={payment.paymentDate || ''}
                disabled={disabled}
                onChange={(e) => onFieldChange('payment.paymentDate', e.target.value)}
              />
            </Field>
          </div>

          <div className="col-md-8">
            <Field label="Payment Notes" htmlFor="ctr-payment-notes">
              <input
                id="ctr-payment-notes"
                type="text"
                className="form-control ctr-input"
                placeholder="Optional bank reference or receipt notes"
                value={payment.notes || ''}
                disabled={disabled}
                onChange={(e) => onFieldChange('payment.notes', e.target.value)}
              />
            </Field>
          </div>
        </div>
      </div>

      {/* Document Pending Notice / Isolated Local Dev Dummy Submission Option */}
      {!docsComplete ? (
        <div className="ctr-card-subtle border-warning border-opacity-50">
          <div className="d-flex align-items-start gap-2">
            <i className="bi bi-exclamation-triangle-fill text-warning mt-1" />
            <div className="flex-grow-1">
              <div className="fw-bold text-white">Required Documents Pending</div>
              <div className="small mt-1" style={{ color: '#cbd5e1' }}>
                Production submission requires all required supporting documents to be uploaded (
                {documentSummary.uploadedRequiredCount || 0}/{documentSummary.requiredCount || 4}{' '}
                complete). Missing documents remain marked <strong>Document Pending</strong>. You
                may safely save this application as a draft at any time.
              </div>

              {canUseDevDummyBypass && !disabled ? (
                <div className="form-check mt-3 p-2 rounded" style={{ background: 'rgba(212,175,55,0.08)' }}>
                  <input
                    id="ctr-dev-dummy-bypass"
                    type="checkbox"
                    className="form-check-input ms-0 me-2"
                    checked={Boolean(devDummyBypass)}
                    onChange={(e) => onToggleDevDummyBypass?.(e.target.checked)}
                  />
                  <label className="form-check-label small text-warning fw-semibold" htmlFor="ctr-dev-dummy-bypass">
                    Local Test Mode Only: Allow dummy application submission without uploaded
                    documents (Document Pending remains visible; no fake upload records created).
                  </label>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
