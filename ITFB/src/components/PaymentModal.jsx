import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
} from '../constants/categories.js';
import { validatePayment } from '../utils/validators.js';

export default function PaymentModal({
  isOpen,
  initialPayment,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState({
    applicable: false,
    status: 'Not Required',
    amount: '',
    receiptNumber: '',
    paymentDate: '',
    paymentMethod: '',
    remarks: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen && initialPayment) {
      setForm({
        applicable: Boolean(initialPayment.applicable),
        status: initialPayment.status || 'Not Required',
        amount:
          initialPayment.amount !== undefined && initialPayment.amount !== null
            ? initialPayment.amount
            : '',
        receiptNumber: initialPayment.receiptNumber || '',
        paymentDate: initialPayment.paymentDate || '',
        paymentMethod: initialPayment.paymentMethod || '',
        remarks: initialPayment.remarks || '',
      });
      setErrors({});
    }
  }, [isOpen, initialPayment]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validatePayment(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSave(form);
  };

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.78)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div
          className="modal-content"
          style={{
            backgroundColor: '#111827',
            border: '1px solid rgba(148, 163, 184, 0.28)',
          }}
        >
          <div className="modal-header border-secondary border-opacity-25">
            <h5 className="modal-title fw-semibold">Update Payment Information</h5>
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline"
              onClick={onClose}
              disabled={saving}
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="form-check form-switch mb-3">
                <input
                  id="modalPaymentApplicable"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.applicable}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setForm((prev) => ({
                      ...prev,
                      applicable: checked,
                      status: checked
                        ? prev.status === 'Not Required'
                          ? 'Pending'
                          : prev.status
                        : 'Not Required',
                    }));
                  }}
                />
                <label
                  htmlFor="modalPaymentApplicable"
                  className="form-check-label fw-medium"
                >
                  Payment applicable to this application
                </label>
              </div>

              {form.applicable && (
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Payment Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, status: e.target.value }))
                      }
                    >
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Amount (LKR)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={form.amount}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, amount: e.target.value }))
                      }
                    />
                    {errors.paymentAmount && (
                      <div className="text-danger small mt-1">
                        {errors.paymentAmount}
                      </div>
                    )}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Receipt Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.receiptNumber}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          receiptNumber: e.target.value,
                        }))
                      }
                    />
                    {errors.paymentReceiptNumber && (
                      <div className="text-danger small mt-1">
                        {errors.paymentReceiptNumber}
                      </div>
                    )}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Payment Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={form.paymentDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          paymentDate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Payment Method</label>
                    <select
                      className="form-select"
                      value={form.paymentMethod}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          paymentMethod: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select method</option>
                      {PAYMENT_METHOD_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="mt-3">
                <label className="form-label">Payment Remarks</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={form.remarks}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, remarks: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="modal-footer border-secondary border-opacity-25">
              <button
                type="button"
                className="btn btn-scbc-outline"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-scbc-cyan"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Payment Info'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
