import { CheckCircle2, Download, FilePlus2, ShieldCheck } from 'lucide-react';
import { generateCtfnPdf } from '../../utils/pdfGenerator';

export function SubmissionConfirmation({
  submissionResult,
  formData,
  onStartNewFiling,
}) {
  const { referenceNumber, submittedAt } = submissionResult;
  const formattedTime = submittedAt ? new Date(submittedAt).toLocaleString() : '';

  const handleDownloadPdf = () => {
    generateCtfnPdf({
      formData,
      referenceNumber,
      submittedAt,
    });
  };

  return (
    <section className="ctfn-form-card" aria-label="Submission Confirmation">
      <div className="ctfn-confirmation-hero">
        <div className="ctfn-confirmation-icon">
          <CheckCircle2 size={34} />
        </div>
        <span className="ctfn-section-badge" style={{ marginBottom: 10 }}>
          SECTION 09 &middot; SUBMISSION CONFIRMED
        </span>
        <h2 style={{ fontSize: 26, fontWeight: 800, color: '#f8fafc', marginBottom: 8 }}>
          CTFN No Operation Application Submitted Successfully
        </h2>
        <p style={{ fontSize: 14.5, color: '#cbd5e1', maxWidth: 640, margin: '0 auto' }}>
          Your corporate non-operation filing has been stored in Cloud Firestore with status{' '}
          <strong style={{ color: '#34d399' }}>Submitted</strong> and supporting document links
          attached.
        </p>

        <div className="ctfn-ref-badge">
          <ShieldCheck size={18} />
          <span>Reference: {referenceNumber}</span>
        </div>
      </div>

      <div className="ctfn-review-grid" style={{ marginBottom: 26 }}>
        <div className="ctfn-review-card">
          <div className="ctfn-subcard-title" style={{ marginBottom: 12, fontSize: 14.5 }}>
            Submission Metadata
          </div>
          <dl className="ctfn-review-dl">
            <div>
              <dt className="ctfn-review-dt">Submission Reference</dt>
              <dd className="ctfn-review-dd ctfn-mono">{referenceNumber}</dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Submission Date &amp; Time</dt>
              <dd className="ctfn-review-dd">{formattedTime}</dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Directors Recorded</dt>
              <dd className="ctfn-review-dd">{formData.directors.length}</dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Documents Attached</dt>
              <dd className="ctfn-review-dd">{formData.documents.length}</dd>
            </div>
          </dl>
        </div>

        <div className="ctfn-review-card">
          <div className="ctfn-subcard-title" style={{ marginBottom: 12, fontSize: 14.5 }}>
            Company Information
          </div>
          <dl className="ctfn-review-dl">
            <div>
              <dt className="ctfn-review-dt">Company Name</dt>
              <dd className="ctfn-review-dd">{formData.companyDetails.companyName}</dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Registration Number</dt>
              <dd className="ctfn-review-dd ctfn-mono">
                {formData.companyDetails.registrationNumber}
              </dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Reporting Period</dt>
              <dd className="ctfn-review-dd">{formData.financialYearDetails.reportingPeriod}</dd>
            </div>
            <div>
              <dt className="ctfn-review-dt">Authorized Signatory</dt>
              <dd className="ctfn-review-dd">
                {formData.declaration.authorizedPersonName} ({formData.declaration.designation})
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="ctfn-btn ctfn-btn--gold" onClick={handleDownloadPdf}>
          <Download size={17} />
          <span>Download Official CTFN PDF</span>
        </button>

        <button
          type="button"
          className="ctfn-btn ctfn-btn--secondary"
          onClick={onStartNewFiling}
        >
          <FilePlus2 size={17} />
          <span>Start New CTFN Filing</span>
        </button>
      </div>
    </section>
  );
}
