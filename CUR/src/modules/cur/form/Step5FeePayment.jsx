import Field from '../components/Field.jsx';
import { PAYMENT_STATUS } from '../constants.js';
import { calcTotal, formatLKR } from '../utils/fees.js';

export default function Step5FeePayment({ form, update, errors, disabled }) {
  const { fees, payment } = form;
  const total = calcTotal(fees.governmentFee, fees.serviceFee);
  const requiresReceipt = payment.status === 'Partial' || payment.status === 'Paid';

  return (
    <div className="row g-3">
      <div className="col-12">
        <h5 className="mb-1">Step 5 — Fee and Payment Tracking</h5>
        <p className="text-muted small mb-0">
          Record the applicable Government / Customs Fee, SCBC Service Fee, and client payment status.
        </p>
      </div>

      <Field
        label="Government / Customs Fee (LKR)"
        type="number"
        required
        col="col-md-4"
        value={fees.governmentFee}
        onChange={(v) => update('fees.governmentFee', v)}
        error={errors['fees.governmentFee']}
        disabled={disabled}
        placeholder="0.00"
      />

      <Field
        label="SCBC Service Fee (LKR)"
        type="number"
        required
        col="col-md-4"
        value={fees.serviceFee}
        onChange={(v) => update('fees.serviceFee', v)}
        error={errors['fees.serviceFee']}
        disabled={disabled}
        placeholder="0.00"
      />

      <div className="col-md-4">
        <label className="form-label" htmlFor="cur_total_amount">
          Total Amount (LKR)
        </label>
        <input
          id="cur_total_amount"
          type="text"
          className="form-control fw-bold"
          value={formatLKR(total)}
          readOnly
          disabled
        />
        <div className="form-text">Automatically calculated (Government Fee + Service Fee).</div>
      </div>

      <Field
        label="Payment Status"
        type="select"
        required
        col="col-md-4"
        options={PAYMENT_STATUS}
        value={payment.status}
        onChange={(v) => update('payment.status', v)}
        error={errors['payment.status']}
        disabled={disabled}
      />

      <Field
        label="Payment Date"
        type="date"
        required={requiresReceipt}
        col="col-md-4"
        value={payment.date}
        onChange={(v) => update('payment.date', v)}
        error={errors['payment.date']}
        disabled={disabled}
        help={requiresReceipt ? 'Mandatory when Partial or Paid.' : 'Optional while Unpaid.'}
      />

      <Field
        label="Receipt / Reference Number"
        required={requiresReceipt}
        col="col-md-4"
        value={payment.receiptNo}
        onChange={(v) => update('payment.receiptNo', v)}
        error={errors['payment.receiptNo']}
        disabled={disabled}
        placeholder="Bank slip or official receipt no."
        help={requiresReceipt ? 'Mandatory when Partial or Paid.' : 'Optional while Unpaid.'}
      />
    </div>
  );
}
