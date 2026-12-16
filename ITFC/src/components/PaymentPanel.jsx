import React, { useEffect, useState } from 'react';
import { Banknote, Save } from 'lucide-react';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../constants/collections';
import { formatCurrency } from '../utils/formatters';
import { validateStep4 } from '../utils/validation';

export default function PaymentPanel({
  application,
  onSavePayment,
  saving = false,
}) {
  const [editing, setEditing] = useState(false);
  const [paymentForm, setPaymentForm] = useState(application.payment || {});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setPaymentForm(application.payment || {});
  }, [application]);

  const handleField = (field, value) => {
    const next = { ...paymentForm, [field]: value };
    if (field === 'paymentStatus' && value === 'Paid' && paymentForm.feeAmount) {
      next.paidAmount = paymentForm.feeAmount;
    } else if (field === 'paymentStatus' && value === 'Unpaid') {
      next.paidAmount = '0';
    }
    setPaymentForm(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateStep4({ payment: paymentForm });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const ok = await onSavePayment?.(paymentForm);
    if (ok) {
      setEditing(false);
    }
  };

  const pay = application.payment || {};

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <Banknote size={18} className="text-scbc-gold" />
          <h3 className="h6 mb-0 fw-bold">Fee &amp; Payment Tracking</h3>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-scbc-outline"
          onClick={() => setEditing((v) => !v)}
        >
          {editing ? 'Cancel' : 'Update Payment'}
        </button>
      </div>

      <div className="scbc-panel-body">
        {!editing ? (
          <div className="row g-3 small">
            <div className="col-6 col-md-3">
              <div className="text-scbc-muted">Payment Status</div>
              <div className="fw-bold mt-1">{pay.paymentStatus || 'Unpaid'}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-scbc-muted">Fee Amount</div>
              <div className="fw-bold font-mono mt-1">
                {formatCurrency(pay.feeAmount ?? 0)}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-scbc-muted">Paid Amount</div>
              <div className="fw-bold font-mono text-scbc-emerald mt-1">
                {formatCurrency(pay.paidAmount ?? 0)}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-scbc-muted">Method / Receipt</div>
              <div className="mt-1">
                {pay.paymentMethod || 'N/A'}{' '}
                {pay.receiptNumber ? `(${pay.receiptNumber})` : ''}
              </div>
            </div>
            {pay.paymentDate && (
              <div className="col-md-4">
                <div className="text-scbc-muted">Payment Date</div>
                <div className="font-mono mt-1">{pay.paymentDate}</div>
              </div>
            )}
            {pay.paymentNotes && (
              <div className="col-md-8">
                <div className="text-scbc-muted">Payment Notes</div>
                <div className="mt-1">{pay.paymentNotes}</div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Payment Status</label>
              <select
                className="form-select form-select-sm"
                value={paymentForm.paymentStatus || 'Unpaid'}
                onChange={(e) => handleField('paymentStatus', e.target.value)}
              >
                {PAYMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Fee Amount (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className={`form-control form-control-sm font-mono ${
                  errors.feeAmount ? 'is-invalid' : ''
                }`}
                value={paymentForm.feeAmount ?? ''}
                onChange={(e) => handleField('feeAmount', e.target.value)}
              />
              {errors.feeAmount && (
                <div className="invalid-feedback">{errors.feeAmount}</div>
              )}
            </div>
            <div className="col-md-4">
              <label className="form-label">Paid Amount (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className={`form-control form-control-sm font-mono ${
                  errors.paidAmount ? 'is-invalid' : ''
                }`}
                value={paymentForm.paidAmount ?? ''}
                onChange={(e) => handleField('paidAmount', e.target.value)}
              />
              {errors.paidAmount && (
                <div className="invalid-feedback">{errors.paidAmount}</div>
              )}
            </div>
            <div className="col-md-4">
              <label className="form-label">Method</label>
              <select
                className={`form-select form-select-sm ${
                  errors.paymentMethod ? 'is-invalid' : ''
                }`}
                value={paymentForm.paymentMethod || 'N/A'}
                onChange={(e) => handleField('paymentMethod', e.target.value)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {errors.paymentMethod && (
                <div className="invalid-feedback">{errors.paymentMethod}</div>
              )}
            </div>
            <div className="col-md-4">
              <label className="form-label">Receipt No.</label>
              <input
                type="text"
                className={`form-control form-control-sm font-mono ${
                  errors.receiptNumber ? 'is-invalid' : ''
                }`}
                value={paymentForm.receiptNumber || ''}
                onChange={(e) => handleField('receiptNumber', e.target.value)}
              />
              {errors.receiptNumber && (
                <div className="invalid-feedback">{errors.receiptNumber}</div>
              )}
            </div>
            <div className="col-md-4">
              <label className="form-label">Payment Date</label>
              <input
                type="date"
                className={`form-control form-control-sm ${
                  errors.paymentDate ? 'is-invalid' : ''
                }`}
                value={paymentForm.paymentDate || ''}
                onChange={(e) => handleField('paymentDate', e.target.value)}
              />
              {errors.paymentDate && (
                <div className="invalid-feedback">{errors.paymentDate}</div>
              )}
            </div>
            <div className="col-12">
              <label className="form-label">Payment Notes</label>
              <input
                type="text"
                className={`form-control form-control-sm ${
                  errors.paymentNotes ? 'is-invalid' : ''
                }`}
                value={paymentForm.paymentNotes || ''}
                onChange={(e) => handleField('paymentNotes', e.target.value)}
              />
              {errors.paymentNotes && (
                <div className="invalid-feedback">{errors.paymentNotes}</div>
              )}
            </div>
            <div className="col-12 d-flex justify-content-end">
              <button
                type="submit"
                className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
                disabled={saving}
              >
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save Payment Update'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
