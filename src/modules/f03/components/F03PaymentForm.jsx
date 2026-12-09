import { PAYMENT_REQUIRED_OPTIONS, PAYMENT_STATUSES } from '../utils/f03Constants.js';

export default function F03PaymentForm({
  data = {},
  errors = {},
  locked = false,
  onChange,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Payment Records (Manual Internal Record-Keeping)</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        For internal staff tracking only (no online payment gateway). Upload payment proof under &quot;Payment Receipt&quot; in Documents.
      </p>

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Payment Required?</label>
          <select
            value={data.paymentRequired || 'Not Confirmed'}
            onChange={(e) => onChange('paymentRequired', e.target.value)}
            disabled={locked}
          >
            {PAYMENT_REQUIRED_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Payment Status</label>
          <select
            value={data.paymentStatus || 'Not Confirmed'}
            onChange={(e) => onChange('paymentStatus', e.target.value)}
            disabled={locked}
          >
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Payment Amount (LKR)</label>
          <input
            inputMode="decimal"
            value={data.paymentAmount || ''}
            onChange={(e) => onChange('paymentAmount', e.target.value)}
            placeholder="0.00"
            disabled={locked}
          />
          {errors.paymentAmount && <span className="f03-err-text">{errors.paymentAmount}</span>}
        </div>

        <div className="f03-field">
          <label>Payment Date</label>
          <input
            type="date"
            value={data.paymentDate || ''}
            onChange={(e) => onChange('paymentDate', e.target.value)}
            disabled={locked}
          />
          {errors.paymentDate && <span className="f03-err-text">{errors.paymentDate}</span>}
        </div>

        <div className="f03-field">
          <label>Payment Reference Number</label>
          <input
            value={data.paymentReferenceNumber || ''}
            onChange={(e) => onChange('paymentReferenceNumber', e.target.value)}
            placeholder="Receipt / voucher ref."
            disabled={locked}
          />
        </div>
      </div>

      <div className="f03-field" style={{ marginTop: 14 }}>
        <label>Payment Remarks</label>
        <textarea
          rows={2}
          value={data.paymentRemarks || ''}
          onChange={(e) => onChange('paymentRemarks', e.target.value)}
          placeholder="Notes on ROC fee or SCBC service charge payment"
          disabled={locked}
        />
      </div>
    </div>
  );
}
