import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Edit3, Eye, FileText, X } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDate, formatDateTime, formatLKR } from '../utils/formatters';
import { getDisplayTaxPeriod } from '../utils/dateUtils';
import { recordFilingPayment } from '../services/stfFilingService';
import { useApp } from '../context/AppContext';

export default function FilingDetailModal({ filing, onClose, onPreviewDocument }) {
  const { documents, addFlash } = useApp();
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState(
    filing ? String(filing.ssclPayable || filing.alreadyPaid || 0) : ''
  );
  const [payDate, setPayDate] = useState(
    filing?.paymentDate || new Date().toISOString().slice(0, 10)
  );
  const [payRef, setPayRef] = useState(filing?.paymentReferenceNumber || '');
  const [savingPay, setSavingPay] = useState(false);

  if (!filing) return null;

  const attachedDocs = documents.filter(
    (d) => d.relatedFilingId === filing.id || (filing.documentIds || []).includes(d.id)
  );

  const stages = ['Draft', 'Pending Documents', 'Filed', 'Paid'];
  const currentIdx = stages.indexOf(filing.filingStatus);

  async function handlePaymentSubmit(e) {
    e.preventDefault();
    setSavingPay(true);
    try {
      await recordFilingPayment(
        filing,
        { alreadyPaid: payAmount, paymentDate: payDate, paymentReferenceNumber: payRef }
      );
      addFlash('Payment information recorded successfully.', 'success');
      setShowPayForm(false);
      onClose();
    } catch (err) {
      addFlash(err?.message || 'Failed to record payment.', 'error');
    } finally {
      setSavingPay(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="glass modal-card wide">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <div>
            <span className="eyebrow">STF – SSCL Filing Record</span>
            <h2 style={{ margin: '.2rem 0' }}>
              {filing.companyName} — {getDisplayTaxPeriod(filing)}
            </h2>
            <small>
              TIN: <span className="mono">{filing.tinNumber}</span> • Assessment Year:{' '}
              {filing.assessmentYear} • Rule Version: v{filing.taxRuleVersion || 1}
            </small>
          </div>
          <div className="row" style={{ gap: '.5rem' }}>
            <StatusBadge status={filing.filingStatus} />
            <StatusBadge status={filing.paymentStatus || 'Unpaid'} />
            <button type="button" className="btn btn-sm" onClick={onClose}>
              <X size={14} /> Close
            </button>
          </div>
        </div>

        <div className="stages">
          {stages.map((st, idx) => (
            <div
              key={st}
              className={`stage ${idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : ''}`}
            >
              {st}
            </div>
          ))}
        </div>

        <div className="grid g2" style={{ marginTop: '1rem' }}>
          <div className="glass" style={{ padding: '1rem' }}>
            <h3>Company & Period Details</h3>
            <div className="calc-line">
              <span className="muted">Company Type</span>
              <span>{filing.companyType || '—'}</span>
            </div>
            <div className="calc-line">
              <span className="muted">BR Number</span>
              <span className="mono">{filing.brNumber || '—'}</span>
            </div>
            <div className="calc-line">
              <span className="muted">SSCL Reg. No.</span>
              <span className="mono">
                {filing.ssclRegistered === 'Yes' ? filing.ssclRegistrationNumber || '—' : 'Not Registered'}
              </span>
            </div>
            <div className="calc-line">
              <span className="muted">Period Dates</span>
              <span>
                {formatDate(filing.quarterStartDate)} – {formatDate(filing.quarterEndDate)}
              </span>
            </div>
            <div className="calc-line">
              <span className="muted">Created / Updated By</span>
              <span>
                {filing.createdBy} / {filing.updatedBy}
              </span>
            </div>
            <div className="calc-line">
              <span className="muted">IRD Acknowledgement</span>
              <span className="mono">{filing.irdAcknowledgementNumber || 'Pending'}</span>
            </div>
          </div>

          <div className="calc-panel">
            <h3>SSCL Calculation Snapshot</h3>
            <div className="calc-line">
              <span className="muted">Total Turnover</span>
              <span>{formatLKR(filing.totalTurnover)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Exempt Turnover</span>
              <span>{formatLKR(filing.exemptTurnover)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Liable Turnover ({filing.applicableLiablePercentage}%)</span>
              <strong>{formatLKR(filing.liableTurnover)}</strong>
            </div>
            <div className="calc-line">
              <span className="muted">Gross SSCL Payable ({filing.ssclRate}%)</span>
              <strong>{formatLKR(filing.ssclPayable)}</strong>
            </div>
            <div className="calc-line">
              <span className="muted">SSCL Already Paid</span>
              <span>{formatLKR(filing.alreadyPaid)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Penalty / Interest</span>
              <span>{formatLKR(filing.penaltyInterest)}</span>
            </div>
            <div className="calc-line total">
              <span>Total Amount Due</span>
              <span>{formatLKR(filing.totalAmountDue)}</span>
            </div>
          </div>
        </div>

        <div className="glass" style={{ padding: '1rem', marginTop: '1rem' }}>
          <div className="row between" style={{ marginBottom: '.6rem' }}>
            <h3 style={{ margin: 0 }}>Attached Documents ({attachedDocs.length})</h3>
            <small>Uploaded By: {filing.uploadedBy || '—'}</small>
          </div>
          {attachedDocs.length === 0 ? (
            <p style={{ margin: 0 }}>No supporting documents linked to this filing yet.</p>
          ) : (
            <div className="grid g2">
              {attachedDocs.map((docItem) => (
                <div
                  key={docItem.id}
                  className="row between"
                  style={{
                    padding: '.55rem .8rem',
                    borderRadius: 12,
                    border: '1px solid var(--line)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '.86rem' }}>{docItem.documentType}</div>
                    <small className="mono">{docItem.fileName}</small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onPreviewDocument && onPreviewDocument(docItem)}
                  >
                    <Eye size={13} /> View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {filing.remarks && (
          <div className="notice info" style={{ marginTop: '1rem', marginBottom: 0 }}>
            <FileText size={16} style={{ flex: 'none', marginTop: 2 }} />
            <div>
              <strong>Remarks ({filing.remarkCategory || 'General'}):</strong> {filing.remarks}
            </div>
          </div>
        )}

        {showPayForm && (
          <form
            onSubmit={handlePaymentSubmit}
            className="glass"
            style={{ marginTop: '1rem', padding: '1rem', borderColor: 'rgba(16,185,129,.45)' }}
          >
            <h3>Record / Update SSCL Payment</h3>
            <div className="grid g3">
              <div className="field">
                <label>Amount Paid (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Payment Date</label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Payment Reference No.</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="IRD / Bank Ref No."
                  required
                />
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-sm" onClick={() => setShowPayForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-sm btn-green" disabled={savingPay}>
                <CheckCircle2 size={14} /> {savingPay ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        )}

        <div className="row between" style={{ marginTop: '1.1rem' }}>
          <small>Last updated: {formatDateTime(filing.updatedAt)}</small>
          <div className="row" style={{ gap: '.5rem' }}>
            <button
              type="button"
              className="btn btn-sm btn-green"
              onClick={() => setShowPayForm((v) => !v)}
            >
              <CreditCard size={14} /> Record Payment
            </button>
            <Link to={`/filings/edit/${filing.id}`} className="btn btn-sm btn-gold" onClick={onClose}>
              <Edit3 size={14} /> Edit Filing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
