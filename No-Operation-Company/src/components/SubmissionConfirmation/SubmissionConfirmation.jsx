import { CheckCircle2, Download, FilePlus2, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { generateCtfnPdf } from '../../utils/pdfGenerator';
import '../../styles/buttons.css';
import '../../styles/formSections.css';

export function SubmissionConfirmation({
  submissionResult,
  formData,
  onStartNewFiling,
  onGoToDashboard,
  onViewDetails,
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
    <section className="glass reveal" aria-label="Submission Confirmation">
      <div className="confirmation-hero">
        <div className="confirmation-icon">
          <CheckCircle2 size={32} />
        </div>
        <span className="eyebrow" style={{ display: 'block', marginBottom: '.45rem' }}>
          SECTION 09 &middot; SUBMISSION CONFIRMED
        </span>
        <h2>CTFN No Operation Application Submitted Successfully</h2>
        <p style={{ maxWidth: 640, margin: '0 auto' }}>
          Your corporate non-operation filing has been stored in Cloud Firestore with status{' '}
          <strong style={{ color: 'var(--emerald)' }}>Submitted</strong> and supporting document
          links attached.
        </p>

        <div className="ref-badge">
          <ShieldCheck size={17} />
          <span>Reference: {referenceNumber}</span>
        </div>
      </div>

      <div className="review-grid" style={{ marginBottom: '1.6rem' }}>
        <div className="review-card">
          <div className="subcard-title" style={{ marginBottom: '.8rem' }}>
            Submission Metadata
          </div>
          <dl className="review-dl">
            <div>
              <dt className="review-dt">Submission Reference</dt>
              <dd className="review-dd ctfn-mono">{referenceNumber}</dd>
            </div>
            <div>
              <dt className="review-dt">Submission Date &amp; Time</dt>
              <dd className="review-dd">{formattedTime}</dd>
            </div>
            <div>
              <dt className="review-dt">Directors Recorded</dt>
              <dd className="review-dd">{formData.directors.length}</dd>
            </div>
            <div>
              <dt className="review-dt">Documents Attached</dt>
              <dd className="review-dd">{formData.documents.length}</dd>
            </div>
          </dl>
        </div>

        <div className="review-card">
          <div className="subcard-title" style={{ marginBottom: '.8rem' }}>
            Company Information
          </div>
          <dl className="review-dl">
            <div>
              <dt className="review-dt">Company Name</dt>
              <dd className="review-dd">{formData.companyDetails.companyName}</dd>
            </div>
            <div>
              <dt className="review-dt">Registration Number</dt>
              <dd className="review-dd ctfn-mono">{formData.companyDetails.registrationNumber}</dd>
            </div>
            <div>
              <dt className="review-dt">Reporting Period</dt>
              <dd className="review-dd">{formData.financialYearDetails.reportingPeriod}</dd>
            </div>
            <div>
              <dt className="review-dt">Authorized Signatory</dt>
              <dd className="review-dd">
                {formData.declaration.authorizedPersonName} ({formData.declaration.designation})
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn btn-gold" onClick={handleDownloadPdf}>
          <Download size={16} />
          <span>Download Official CTFN PDF</span>
        </button>

        {onViewDetails && (
          <button type="button" className="btn btn-green" onClick={onViewDetails}>
            <ShieldCheck size={16} />
            <span>View Application Details</span>
          </button>
        )}

        <button type="button" className="btn" onClick={onStartNewFiling}>
          <FilePlus2 size={16} />
          <span>Start New CTFN Filing</span>
        </button>

        {onGoToDashboard && (
          <button type="button" className="btn" onClick={onGoToDashboard}>
            <LayoutDashboard size={16} />
            <span>Back to Dashboard</span>
          </button>
        )}
      </div>
    </section>
  );
}
