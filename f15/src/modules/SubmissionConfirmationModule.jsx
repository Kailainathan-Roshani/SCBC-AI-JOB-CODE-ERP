import React from 'react';
import { CheckCircle2, Download, PlusCircle, Printer } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { downloadForm15Pdf } from '../utils/pdfGenerator';
import { formatCurrency, formatTimestamp } from '../utils/formatters';

export default function SubmissionConfirmationModule() {
  const { bundle, prevStep, startNewApplication, goToStep, addFlash } = useForm15();

  const {
    application,
    company,
    shareCapital = [],
    shareholders = [],
    directors = [],
    secretary,
    attachments = [],
    declaration,
    payments = [],
    submissionRecord,
  } = bundle;

  const latestPayment = payments[0] || null;
  const isCompleted = Boolean(submissionRecord && latestPayment);

  const handleDownloadPdf = () => {
    try {
      downloadForm15Pdf(bundle);
      addFlash('Form 15 Annual Return PDF downloaded.', 'success');
    } catch (err) {
      addFlash(err?.message || 'Failed to generate PDF.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <div className="glass reveal">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.75rem' }}>
            <span
              className="card-icon"
              style={{
                marginBottom: 0,
                background: isCompleted ? 'rgba(16,185,129,.15)' : 'rgba(234,179,8,.12)',
                borderColor: isCompleted ? 'rgba(16,185,129,.45)' : 'rgba(234,179,8,.35)',
                color: isCompleted ? 'var(--emerald)' : 'var(--gold)',
              }}
            >
              <CheckCircle2 size={22} />
            </span>
            <div>
              <div className="eyebrow">
                {isCompleted ? 'Form 15 Filing Recorded' : 'Pending Final Payment / Submission'}
              </div>
              <h2 style={{ margin: '.2rem 0 0' }}>
                {isCompleted
                  ? 'Submission Confirmation & Filing Receipt'
                  : 'Complete Submission & Payment to Finalize'}
              </h2>
            </div>
          </div>

          <span className={`badge ${isCompleted ? 'ok' : 'warn'}`}>
            {application?.status || 'Draft'}
          </span>
        </div>

        <div className="notice">
          <strong>Filing Scope Statement:</strong> This confirmation certifies that your Form 15
          Annual Return data, attachments, declaration, and payment record have been saved in this
          system&apos;s Cloud Firestore database. Official statutory acceptance by a government
          Registrar of Companies requires an authorized registry API integration or manual lodgment
          using the generated Form 15 PDF.
        </div>

        <div className="grid g3" style={{ marginTop: '1rem' }}>
          <div className="glass-sub">
            <small className="muted">Receipt / Submission ID</small>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--gold)', marginTop: '.25rem' }}>
              {submissionRecord?.receiptNumber || application?.submissionReceiptNumber || 'Pending'}
            </div>
          </div>
          <div className="glass-sub">
            <small className="muted">Company &amp; Registration No.</small>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '.25rem' }}>
              {company?.companyName || '—'}
            </div>
            <small>{company?.registrationNumber || '—'}</small>
          </div>
          <div className="glass-sub">
            <small className="muted">Payment Recorded</small>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--emerald)', marginTop: '.25rem' }}>
              {latestPayment
                ? formatCurrency(latestPayment.amount, latestPayment.currency || 'USD')
                : 'Not Recorded'}
            </div>
            <small>{latestPayment?.referenceNumber || '—'}</small>
          </div>
        </div>

        <hr className="section-divider" />

        <div className="grid g2">
          <div>
            <h3>Filing Audit Timeline</h3>
            <ul className="timeline">
              <li>
                <strong>Company &amp; Statutory Registers Prepared</strong>
                <br />
                <small>
                  {shareCapital.length} share class(es), {shareholders.length} shareholder(s),{' '}
                  {directors.length} director(s), Secretary: {secretary?.fullName || '—'}
                </small>
              </li>
              <li>
                <strong>Supporting Documents &amp; Declaration</strong>
                <br />
                <small>
                  {attachments.length} attachment(s) &middot; Signed by{' '}
                  {declaration?.declarantName || 'Pending'}
                </small>
              </li>
              <li>
                <strong>Review &amp; Application Record Locked</strong>
                <br />
                <small>
                  {submissionRecord?.submittedAt
                    ? formatTimestamp(submissionRecord.submittedAt)
                    : 'Not yet submitted'}
                </small>
              </li>
              <li>
                <strong>Payment Reference Recorded</strong>
                <br />
                <small>
                  {latestPayment
                    ? `${latestPayment.paymentMethod} (${latestPayment.referenceNumber}) on ${formatTimestamp(
                        latestPayment.paidAt || latestPayment.createdAt
                      )}`
                    : 'Pending payment record'}
                </small>
              </li>
            </ul>
          </div>

          <div className="glass-sub">
            <h3>Summary Particulars</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>Application Ref</th>
                    <td>{application?.referenceNumber || '—'}</td>
                  </tr>
                  <tr>
                    <th>Annual Return Date</th>
                    <td>{company?.annualReturnDate || '—'}</td>
                  </tr>
                  <tr>
                    <th>Financial Year-End</th>
                    <td>{company?.financialYearEnd || '—'}</td>
                  </tr>
                  <tr>
                    <th>Declarant</th>
                    <td>
                      {declaration?.declarantName || '—'} ({declaration?.declarantRole || '—'})
                    </td>
                  </tr>
                  <tr>
                    <th>Confirmed At</th>
                    <td>
                      {formatTimestamp(
                        submissionRecord?.confirmedAt || submissionRecord?.submittedAt
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="actions between no-print">
          <div className="row" style={{ gap: '.7rem' }}>
            <button type="button" className="btn" onClick={prevStep}>
              Back to Payment
            </button>
            {!isCompleted && (
              <button type="button" className="btn btn-gold" onClick={() => goToStep(10)}>
                Go to Payment
              </button>
            )}
          </div>

          <div className="row" style={{ gap: '.7rem' }}>
            <button type="button" className="btn" onClick={handlePrint}>
              <Printer size={16} />
              Print Confirmation
            </button>
            <button type="button" className="btn btn-green" onClick={handleDownloadPdf}>
              <Download size={16} />
              Download Form 15 PDF
            </button>
            <button type="button" className="btn btn-gold" onClick={startNewApplication}>
              <PlusCircle size={16} />
              Start New Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
