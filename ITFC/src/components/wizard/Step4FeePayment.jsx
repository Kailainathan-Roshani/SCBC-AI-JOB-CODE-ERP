import React from 'react';
import { Banknote } from 'lucide-react';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../../constants/collections';

export default function Step4FeePayment({ formData, errors = {}, onChange }) {
  const payment = formData.payment || {};

  const updatePayment = (field, value) => {
    const nextPayment = {
      ...payment,
      [field]: value,
    };

    if (field === 'paymentStatus' && value === 'Paid' && payment.feeAmount) {
      nextPayment.paidAmount = payment.feeAmount;
    } else if (field === 'paymentStatus' && value === 'Unpaid') {
      nextPayment.paidAmount = '0';
    }

    onChange({
      ...formData,
      payment: nextPayment,
    });
  };

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <Banknote size={18} className="text-scbc-gold" />
          <h2 className="h6 mb-0 fw-bold">Step 4 — Fee &amp; Payment Tracking</h2>
        </div>
        <span className="small text-scbc-muted">
          Record applicable fee and payment details
        </span>
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label" htmlFor="pay-status">
              Payment Status <span className="text-danger">*</span>
            </label>
            <select
              id="pay-status"
              className={`form-select ${errors.paymentStatus ? 'is-invalid' : ''}`}
              value={payment.paymentStatus || 'Unpaid'}
              onChange={(e) => updatePayment('paymentStatus', e.target.value)}
            >
              {PAYMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {errors.paymentStatus && (
              <div className="invalid-feedback">{errors.paymentStatus}</div>
            )}
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="pay-feeAmount">
              Applicable Fee Amount (LKR)
            </label>
            <input
              id="pay-feeAmount"
              type="number"
              min="0"
              step="0.01"
              className={`form-control font-mono ${
                errors.feeAmount ? 'is-invalid' : ''
              }`}
              placeholder="0.00"
              value={payment.feeAmount ?? ''}
              onChange={(e) => updatePayment('feeAmount', e.target.value)}
            />
            {errors.feeAmount && (
              <div className="invalid-feedback">{errors.feeAmount}</div>
            )}
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="pay-paidAmount">
              Paid Amount (LKR)
            </label>
            <input
              id="pay-paidAmount"
              type="number"
              min="0"
              step="0.01"
              className={`form-control font-mono ${
                errors.paidAmount ? 'is-invalid' : ''
              }`}
              placeholder="0.00"
              value={payment.paidAmount ?? ''}
              onChange={(e) => updatePayment('paidAmount', e.target.value)}
            />
            {errors.paidAmount && (
              <div className="invalid-feedback">{errors.paidAmount}</div>
            )}
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="pay-method">
              Payment Method
            </label>
            <select
              id="pay-method"
              className={`form-select ${errors.paymentMethod ? 'is-invalid' : ''}`}
              value={payment.paymentMethod || 'N/A'}
              onChange={(e) => updatePayment('paymentMethod', e.target.value)}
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
            <label className="form-label" htmlFor="pay-receipt">
              Receipt / Transaction Reference
            </label>
            <input
              id="pay-receipt"
              type="text"
              className={`form-control font-mono ${
                errors.receiptNumber ? 'is-invalid' : ''
              }`}
              placeholder="Receipt or transfer ref"
              value={payment.receiptNumber || ''}
              onChange={(e) => updatePayment('receiptNumber', e.target.value)}
            />
            {errors.receiptNumber && (
              <div className="invalid-feedback">{errors.receiptNumber}</div>
            )}
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="pay-date">
              Payment Date
            </label>
            <input
              id="pay-date"
              type="date"
              className={`form-control ${errors.paymentDate ? 'is-invalid' : ''}`}
              value={payment.paymentDate || ''}
              onChange={(e) => updatePayment('paymentDate', e.target.value)}
            />
            {errors.paymentDate && (
              <div className="invalid-feedback">{errors.paymentDate}</div>
            )}
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="pay-notes">
              Payment Notes / Waiver Justification
            </label>
            <textarea
              id="pay-notes"
              rows="2"
              className={`form-control ${errors.paymentNotes ? 'is-invalid' : ''}`}
              placeholder="Optional payment tracking notes (required if Waived)"
              value={payment.paymentNotes || ''}
              onChange={(e) => updatePayment('paymentNotes', e.target.value)}
            />
            {errors.paymentNotes && (
              <div className="invalid-feedback">{errors.paymentNotes}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
