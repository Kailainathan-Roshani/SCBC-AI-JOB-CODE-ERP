import React, { useEffect, useState } from 'react';
import { CTR_PAYMENT_METHODS, CTR_ROLES } from '../constants';
import { ctrService } from '../services/ctrService';
import { formatCurrency, formatDate } from '../utils/format';
import { isEditableStatus } from '../utils/workflow';
import Field from './Field';
import { PaymentStatusBadge } from './StatusBadge';

export default function PaymentPanel({ application, actor, onUpdated }) {
  const fees = application?.fees || {};
  const payment = application?.payment || {};

  const canModifyPayment =
    actor?.role === CTR_ROLES.ADMIN ||
    (actor?.role === CTR_ROLES.STAFF && isEditableStatus(application?.status, actor?.role));

  const [formState, setFormState] = useState({
    method: payment.method || 'bank_transfer',
    amountPaid: payment.amountPaid ?? 0,
    receiptNumber: payment.receiptNumber || '',
    paymentDate: payment.paymentDate || '',
    notes: payment.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setFormState({
      method: payment.method || 'bank_transfer',
      amountPaid: payment.amountPaid ?? 0,
      receiptNumber: payment.receiptNumber || '',
      paymentDate: payment.paymentDate || '',
      notes: payment.notes || '',
    });
  }, [
    application?.id,
    payment.method,
    payment.amountPaid,
    payment.receiptNumber,
    payment.paymentDate,
    payment.notes,
  ]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!application?.id) return;
    setSaving(true);
    setFeedback(null);

    try {
      const updated = await ctrService.updatePayment(application.id, formState, actor);
      setFeedback({ type: 'success', message: 'Payment record updated.' });
      onUpdated?.(updated);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to update payment.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div className="small" style={{ color: '#9fb2cc' }}>
            Fee Summary {fees.isProvisional ? '(Configurable Provisional Schedule)' : ''}
          </div>
          <div className="fs-5 fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
            Total Payable: {formatCurrency(fees.totalFee, fees.currency)}
          </div>
        </div>
        <PaymentStatusBadge status={payment.status} />
      </div>

      <div className="ctr-card-subtle">
        <div className="d-flex flex-column gap-2">
          {(fees.breakdown || []).map((row) => (
            <div key={row.key} className="d-flex justify-content-between small">
              <span style={{ color: '#cbd5e1' }}>{row.label}</span>
              <span className="fw-semibold text-white">
                {formatCurrency(row.amount, fees.currency)}
              </span>
            </div>
          ))}
          <hr className="border-secondary border-opacity-25 my-1" />
          <div className="d-flex justify-content-between small">
            <span style={{ color: '#9fb2cc' }}>Amount Paid</span>
            <span className="fw-bold text-success">
              {formatCurrency(payment.amountPaid || 0, fees.currency)}
            </span>
          </div>
          <div className="d-flex justify-content-between small">
            <span style={{ color: '#9fb2cc' }}>Balance Due</span>
            <span className="fw-bold text-warning">
              {formatCurrency(payment.balanceDue ?? fees.totalFee ?? 0, fees.currency)}
            </span>
          </div>
          {payment.receiptNumber ? (
            <div className="d-flex justify-content-between small">
              <span style={{ color: '#9fb2cc' }}>Latest Receipt / Ref</span>
              <span className="text-white">
                {payment.receiptNumber} {payment.paymentDate ? `(${formatDate(payment.paymentDate)})` : ''}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {canModifyPayment ? (
        <form onSubmit={handleSave} className="ctr-card-subtle">
          <h4 className="h6 fw-bold text-white mb-3">Record / Update Payment</h4>

          {feedback ? (
            <div
              className={`alert py-2 px-3 small mb-3 ${
                feedback.type === 'success' ? 'alert-success' : 'alert-danger'
              }`}
            >
              {feedback.message}
            </div>
          ) : null}

          <div className="row g-3">
            <div className="col-md-6">
              <Field label="Payment Method">
                <select
                  className="form-select ctr-select"
                  value={formState.method}
                  onChange={(e) => setFormState((prev) => ({ ...prev, method: e.target.value }))}
                >
                  {CTR_PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="col-md-6">
              <Field label={`Amount Paid (${fees.currency || 'LKR'})`}>
                <input
                  type="number"
                  min="0"
                  max={fees.totalFee || undefined}
                  step="0.01"
                  className="form-control ctr-input"
                  value={formState.amountPaid}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, amountPaid: e.target.value }))
                  }
                />
              </Field>
            </div>

            <div className="col-md-6">
              <Field label="Receipt / Reference Number">
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="e.g. CEFTS-2026-8841"
                  value={formState.receiptNumber}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, receiptNumber: e.target.value }))
                  }
                />
              </Field>
            </div>

            <div className="col-md-6">
              <Field label="Payment Date">
                <input
                  type="date"
                  className="form-control ctr-input"
                  value={formState.paymentDate}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, paymentDate: e.target.value }))
                  }
                />
              </Field>
            </div>

            <div className="col-12">
              <Field label="Payment Notes">
                <input
                  type="text"
                  className="form-control ctr-input"
                  placeholder="Optional payment confirmation remarks"
                  value={formState.notes}
                  onChange={(e) => setFormState((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </Field>
            </div>
          </div>

          <div className="mt-3 d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-sm ctr-btn-outline-gold"
              onClick={() =>
                setFormState((prev) => ({ ...prev, amountPaid: Number(fees.totalFee || 0) }))
              }
            >
              Fill Full Amount
            </button>
            <button type="submit" className="btn btn-sm ctr-btn-gold" disabled={saving}>
              {saving ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
