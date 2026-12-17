import React, { useEffect, useState } from 'react';
import { Banknote, Save } from 'lucide-react';
import { PAYMENT_STATUS, PAYMENT_STATUS_LIST } from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import { updateApplicationPayment } from '../services/itfdService';
import { formatDate, formatLkr } from '../utils/formatters';
import { calculateFeeTotals } from '../utils/formModel';
import { PaymentStatusBadge } from './StatusBadge';

export default function PaymentPanel({ application, canEdit = true }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [form, setForm] = useState({
    governmentFee: String(application?.governmentFee ?? 0),
    serviceFee: String(application?.serviceFee ?? 0),
    paidAmount: String(application?.paidAmount ?? 0),
    paymentStatus: application?.paymentStatus || PAYMENT_STATUS.UNPAID,
    paymentDate: application?.paymentDate || '',
    receiptNumber: application?.receiptNumber || '',
  });

  useEffect(() => {
    setForm({
      governmentFee: String(application?.governmentFee ?? 0),
      serviceFee: String(application?.serviceFee ?? 0),
      paidAmount: String(application?.paidAmount ?? 0),
      paymentStatus: application?.paymentStatus || PAYMENT_STATUS.UNPAID,
      paymentDate: application?.paymentDate || '',
      receiptNumber: application?.receiptNumber || '',
    });
  }, [application]);

  if (!application) return null;

  const totals = calculateFeeTotals(form);

  async function handleSave(e) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      await updateApplicationPayment({
        applicationId: application.id,
        paymentData: form,
        user,
      });
      setSuccessMsg('Payment details updated in Firestore.');
      setEditing(false);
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
          <Banknote size={18} className="text-warning" />
          <span>Fee & Payment Tracking</span>
        </h3>
        <div className="d-flex align-items-center gap-2">
          <PaymentStatusBadge status={application.paymentStatus} />
          {canEdit && !editing && (
            <button
              type="button"
              className="btn btn-sm btn-itfd-cyan"
              onClick={() => {
                setError(null);
                setSuccessMsg(null);
                setEditing(true);
              }}
            >
              Update Payment
            </button>
          )}
        </div>
      </div>

      <div className="p-3">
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

        {!editing ? (
          <div className="row g-3 small">
            <div className="col-6 col-md-3">
              <div className="itfd-text-secondary">Government Fee</div>
              <div className="fw-semibold">
                {formatLkr(application.governmentFee)}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="itfd-text-secondary">Service Fee</div>
              <div className="fw-semibold">
                {formatLkr(application.serviceFee)}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="itfd-text-secondary">Total Fee</div>
              <div className="fw-bold text-warning">
                {formatLkr(application.totalFee)}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="itfd-text-secondary">Paid Amount</div>
              <div className="fw-bold text-success">
                {formatLkr(application.paidAmount)}
              </div>
            </div>
            <div className="col-6 col-md-4">
              <div className="itfd-text-secondary">Balance Due</div>
              <div className="fw-semibold">
                {formatLkr(
                  Math.max(
                    0,
                    Number(application.totalFee || 0) -
                      Number(application.paidAmount || 0)
                  )
                )}
              </div>
            </div>
            <div className="col-6 col-md-4">
              <div className="itfd-text-secondary">Payment Date</div>
              <div>{formatDate(application.paymentDate)}</div>
            </div>
            <div className="col-12 col-md-4">
              <div className="itfd-text-secondary">Receipt Number</div>
              <div className="itfd-mono">
                {application.receiptNumber || '—'}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave}>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Government Fee (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control itfd-input"
                  value={form.governmentFee}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, governmentFee: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Service Fee (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control itfd-input"
                  value={form.serviceFee}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, serviceFee: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Calculated Total Fee
                </label>
                <div className="form-control itfd-input fw-bold text-warning">
                  {formatLkr(totals.totalFee)}
                </div>
              </div>
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Payment Status
                </label>
                <select
                  className="form-select itfd-select"
                  value={form.paymentStatus}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, paymentStatus: e.target.value }))
                  }
                  disabled={saving}
                >
                  {PAYMENT_STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Paid Amount (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control itfd-input"
                  value={form.paidAmount}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, paidAmount: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label itfd-form-label">
                  Payment Date
                </label>
                <input
                  type="date"
                  className="form-control itfd-input"
                  value={form.paymentDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, paymentDate: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label itfd-form-label">
                  Receipt Number
                </label>
                <input
                  type="text"
                  className="form-control itfd-input"
                  placeholder="Internal receipt number..."
                  value={form.receiptNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, receiptNumber: e.target.value }))
                  }
                  disabled={saving}
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-itfd-emerald d-inline-flex align-items-center gap-1"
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
