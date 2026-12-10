import { useEffect, useState } from 'react';
import { PAYMENT_STATUS } from '../constants.js';
import { updatePayment } from '../services/curService.js';
import { canUpdatePayment, validatePayment } from '../utils/workflow.js';
import Field from './Field.jsx';

export default function PaymentPanel({ app, user }) {
  const [payment, setPayment] = useState(
    app.payment || { status: 'Unpaid', date: '', receiptNo: '' },
  );
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (app?.payment) setPayment(app.payment);
  }, [app?.payment]);

  if (!canUpdatePayment(app, user)) return null;

  const setField = (key) => (val) => {
    setPayment((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`payment.${key}`];
      return next;
    });
    setFeedback(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const found = validatePayment(payment);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setFeedback(null);
    try {
      await updatePayment(app, user, payment);
      setFeedback({ ok: true, text: 'Payment tracking details updated.' });
    } catch (err) {
      setFeedback({ ok: false, text: err?.message || 'Failed to update payment.' });
    } finally {
      setBusy(false);
    }
  };

  const requiresReceipt = payment.status === 'Partial' || payment.status === 'Paid';

  return (
    <form className="card mb-3" onSubmit={handleSave} noValidate>
      <div className="card-header">
        <strong>Update Payment Tracking</strong>
      </div>
      <div className="card-body">
        {feedback && (
          <div className={`alert alert-${feedback.ok ? 'success' : 'danger'} py-2`} role="alert">
            {feedback.text}
          </div>
        )}
        <div className="row g-3 mb-3">
          <Field
            label="Payment Status"
            type="select"
            required
            options={PAYMENT_STATUS}
            value={payment.status}
            error={errors['payment.status']}
            disabled={busy}
            onChange={setField('status')}
            col="col-md-12"
          />
          <Field
            label="Payment Date"
            type="date"
            required={requiresReceipt}
            value={payment.date}
            error={errors['payment.date']}
            disabled={busy}
            onChange={setField('date')}
            col="col-md-6"
          />
          <Field
            label="Receipt / Reference No"
            required={requiresReceipt}
            value={payment.receiptNo}
            error={errors['payment.receiptNo']}
            disabled={busy}
            onChange={setField('receiptNo')}
            col="col-md-6"
          />
        </div>
        <button type="submit" className="btn btn-outline-primary btn-sm" disabled={busy}>
          {busy ? 'Saving...' : 'Save Payment Update'}
        </button>
      </div>
    </form>
  );
}
