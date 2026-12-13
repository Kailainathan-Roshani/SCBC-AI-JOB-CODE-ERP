import React, { useState, useMemo } from 'react';
import { CreditCard } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { STANDARD_FILING_FEES, CURRENCIES } from '../constants/formModules';
import { validatePayment } from '../utils/validation';
import { formatCurrency, formatTimestamp, generateReferenceCode } from '../utils/formatters';

export default function PaymentModule() {
  const {
    bundle,
    readiness,
    saving,
    prevStep,
    nextStep,
    recordPayment,
    addFlash,
  } = useForm15();

  const existingPayments = bundle.payments || [];
  const isReadyToPay = Boolean(readiness.isReady || bundle.submissionRecord);

  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer / EFT');
  const [currency, setCurrency] = useState('USD');
  const [lateMonths, setLateMonths] = useState(0);
  const [payerName, setPayerName] = useState(
    bundle.declaration?.declarantName || bundle.company?.companyName || ''
  );
  const [referenceNumber, setReferenceNumber] = useState(() => generateReferenceCode('PAY'));
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});

  const totalAmount = useMemo(() => {
    const months = Math.max(0, Number(lateMonths || 0));
    return (
      STANDARD_FILING_FEES.baseFee +
      STANDARD_FILING_FEES.processingRecordFee +
      months * STANDARD_FILING_FEES.latePenaltyPerMonth
    );
  }, [lateMonths]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!isReadyToPay) {
      addFlash('Complete and submit Review & Submit before recording payment.', 'error');
      return;
    }

    const payload = {
      paymentMethod,
      currency,
      baseFee: STANDARD_FILING_FEES.baseFee,
      processingRecordFee: STANDARD_FILING_FEES.processingRecordFee,
      lateMonths: Math.max(0, Number(lateMonths || 0)),
      latePenalty: Math.max(0, Number(lateMonths || 0)) * STANDARD_FILING_FEES.latePenaltyPerMonth,
      amount: totalAmount,
      payerName,
      referenceNumber,
      notes,
    };

    const errs = validatePayment(payload);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      addFlash('Please fill in all required payment record fields.', 'error');
      return;
    }

    await recordPayment(payload);
  };

  return (
    <div className="flat reveal">
      <div className="eyebrow">Step 11 — Fee Assessment &amp; Payment Recording</div>
      <h1>Form 15 Filing Fee &amp; Payment</h1>
      <p className="lead">
        Review the Form 15 statutory fee schedule and log your payment reference in Firestore.
      </p>

      <div className="flow">
        <div className={readiness.isReady ? '' : 'todo'}>
          <div className="n">1</div>
          <h3>Return Validated</h3>
          <p>All Form 15 sections verified in Review &amp; Submit.</p>
        </div>
        <div className={existingPayments.length > 0 ? '' : 'cur'}>
          <div className="n">2</div>
          <h3>Record Payment</h3>
          <p>Log fee method, payer, and transaction reference.</p>
        </div>
        <div className={existingPayments.length > 0 ? '' : 'todo'}>
          <div className="n">3</div>
          <h3>Receipt Issued</h3>
          <p>Generate printable confirmation and PDF filing pack.</p>
        </div>
      </div>

      <h2>Statutory Fee Breakdown</h2>

      <div className="fee-row" style={{ borderBottom: '1px solid var(--line)' }}>
        <span>
          Form 15 Annual Return Base Filing Fee
          <small>Standard annual corporate return record fee</small>
        </span>
        <strong>{formatCurrency(STANDARD_FILING_FEES.baseFee, currency)}</strong>
      </div>

      <div className="fee-row" style={{ borderBottom: '1px solid var(--line)' }}>
        <span>
          Statutory Document Indexing &amp; Record Fee
          <small>Registry schedule &amp; attachments archive</small>
        </span>
        <strong>{formatCurrency(STANDARD_FILING_FEES.processingRecordFee, currency)}</strong>
      </div>

      <div className="fee-row" style={{ borderBottom: '1px solid var(--line)' }}>
        <span>
          Late Filing Penalty ({Math.max(0, Number(lateMonths || 0))} month(s) &times;{' '}
          {formatCurrency(STANDARD_FILING_FEES.latePenaltyPerMonth, currency)})
          <small>Set to 0 if filing within the statutory annual return window</small>
        </span>
        <strong>
          {formatCurrency(
            Math.max(0, Number(lateMonths || 0)) * STANDARD_FILING_FEES.latePenaltyPerMonth,
            currency
          )}
        </strong>
      </div>

      <div className="pay-summary">
        <div>
          <small className="muted">Total Payable</small>
          <div className="price">{formatCurrency(totalAmount, currency)}</div>
        </div>
        <div>
          <small className="muted">Application Reference</small>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', marginTop: '.35rem' }}>
            {bundle.application?.referenceNumber || 'Unsaved Draft'}
          </div>
        </div>
        <div>
          <small className="muted">Payment Status</small>
          <div style={{ marginTop: '.45rem' }}>
            <span className={`badge ${existingPayments.length > 0 ? 'ok' : 'warn'}`}>
              {existingPayments.length > 0 ? 'Payment Recorded' : 'Pending Payment Record'}
            </span>
          </div>
        </div>
      </div>

      <div className="notice">
        <strong>Payment Gateway Disclosure:</strong> No live payment gateway is connected. Submitting
        this form records your payment method, fee breakdown, and reference receipt in Firestore
        collection <code>payments</code> for audit and filing confirmation.
      </div>

      {!isReadyToPay && (
        <div className="alert-bad">
          Complete all required Form 15 sections in <strong>Review &amp; Submit</strong> before
          recording final payment.
        </div>
      )}

      <form onSubmit={handleRecordPayment} noValidate>
        <fieldset className="plain" disabled={!isReadyToPay || saving}>
          <h2>Select Payment Method</h2>
          <div className="pick">
            <label>
              <input
                type="radio"
                name="payMethod"
                value="Bank Transfer / EFT"
                checked={paymentMethod === 'Bank Transfer / EFT'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span className="body">
                <strong>Bank Transfer / EFT</strong>
                Direct corporate remittance or treasury transfer reference.
              </span>
            </label>

            <label>
              <input
                type="radio"
                name="payMethod"
                value="Treasury Receipt / Challan"
                checked={paymentMethod === 'Treasury Receipt / Challan'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span className="body">
                <strong>Treasury Receipt</strong>
                Counter deposit or official bank voucher reference.
              </span>
            </label>

            <label>
              <input
                type="radio"
                name="payMethod"
                value="Corporate Card Reference"
                checked={paymentMethod === 'Corporate Card Reference'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span className="body">
                <strong>Card Authorization Ref</strong>
                Pre-authorized corporate payment slip or settlement code.
              </span>
            </label>
          </div>

          <div className="pay-form">
            <div className="grid g2">
              <div className="field">
                <label htmlFor="payCurrency">Currency</label>
                <select
                  id="payCurrency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="lateMonths">Overdue Months (if late)</label>
                <input
                  id="lateMonths"
                  type="number"
                  min="0"
                  max="60"
                  value={lateMonths}
                  onChange={(e) => setLateMonths(e.target.value)}
                />
              </div>
            </div>

            <div className={`field ${errors.payerName ? 'has-error' : ''}`}>
              <label htmlFor="payerName">Payer / Authorized Remitter Name *</label>
              <input
                id="payerName"
                type="text"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
              />
              {errors.payerName && <p className="err">{errors.payerName}</p>}
            </div>

            <div className={`field ${errors.referenceNumber ? 'has-error' : ''}`}>
              <label htmlFor="payRef">Payment Reference / Voucher Number *</label>
              <input
                id="payRef"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
              {errors.referenceNumber && <p className="err">{errors.referenceNumber}</p>}
            </div>

            <div className="field">
              <label htmlFor="payNotes">Remittance Notes</label>
              <input
                id="payNotes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional bank branch or receipt remark"
              />
            </div>

            <div className="actions">
              <button type="button" className="btn" onClick={prevStep} disabled={saving}>
                Previous
              </button>
              <button type="submit" className="btn btn-gold" disabled={!isReadyToPay || saving}>
                {saving ? <span className="spinner" /> : <CreditCard size={16} />}
                Record Payment &amp; Confirm Submission
              </button>
              {existingPayments.length > 0 && (
                <button type="button" className="btn btn-green" onClick={nextStep}>
                  View Confirmation
                </button>
              )}
            </div>
          </div>
        </fieldset>
      </form>

      {existingPayments.length > 0 && (
        <div className="glass" style={{ marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '.8rem' }}>Recorded Payment History</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Method</th>
                  <th>Payer</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Recorded At</th>
                </tr>
              </thead>
              <tbody>
                {existingPayments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.referenceNumber}</strong>
                    </td>
                    <td>{p.paymentMethod}</td>
                    <td>{p.payerName}</td>
                    <td>{formatCurrency(p.amount, p.currency || 'USD')}</td>
                    <td>
                      <span className="badge ok">{p.status || 'Recorded'}</span>
                    </td>
                    <td>{formatTimestamp(p.paidAt || p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
