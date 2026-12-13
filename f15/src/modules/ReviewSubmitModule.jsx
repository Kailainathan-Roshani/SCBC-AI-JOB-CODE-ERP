import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Send } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { formatCurrency, formatNumber } from '../utils/formatters';
import ModuleFooter from '../components/common/ModuleFooter';

export default function ReviewSubmitModule() {
  const {
    bundle,
    readiness,
    saving,
    goToStep,
    prevStep,
    submitApplication,
    saveCurrentDraft,
    addFlash,
  } = useForm15();

  const [reviewNotes, setReviewNotes] = useState(bundle.submissionRecord?.reviewNotes || '');

  const {
    company,
    shareCapital = [],
    shareholders = [],
    directors = [],
    secretary,
    auditor,
    accountingRecord,
    agmDetail,
    beneficialOwners = [],
    attachments = [],
    declaration,
    application,
  } = bundle;

  const handleSubmit = async () => {
    if (!readiness.isReady) {
      addFlash('Resolve all incomplete sections before submitting Form 15.', 'error');
      return;
    }
    await submitApplication(reviewNotes);
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <div className="glass reveal">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <ClipboardCheck size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>Pre-Submission Validation &amp; Readiness</h3>
              <small>All 9 statutory sections must pass validation before submission</small>
            </div>
          </div>

          <span className={`badge ${readiness.isReady ? 'ok' : 'bad'}`}>
            {readiness.isReady ? 'Ready for Submission' : 'Incomplete Sections Found'}
          </span>
        </div>

        <div className="stages">
          {readiness.checks.map((chk) => (
            <button
              key={chk.id}
              type="button"
              className={`stage ${chk.valid ? 'done' : 'current'}`}
              style={{ background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}
              onClick={() => goToStep(chk.stepIndex)}
            >
              <div>{chk.valid ? 'PASS' : 'FIX'}</div>
              <strong style={{ display: 'block', fontSize: '.78rem' }}>{chk.title}</strong>
            </button>
          ))}
        </div>

        {!readiness.isReady ? (
          <div className="alert-bad" style={{ marginTop: '1rem' }}>
            <div className="row" style={{ gap: '.5rem', marginBottom: '.4rem' }}>
              <AlertTriangle size={16} />
              <strong>Action Required Before Submitting:</strong>
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {readiness.checks
                .filter((c) => !c.valid)
                .map((c) => (
                  <li key={c.id} style={{ marginBottom: '.35rem' }}>
                    <strong>{c.title}:</strong> {c.issues.join(' ')}{' '}
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ marginLeft: '.4rem', padding: '.15rem .5rem' }}
                      onClick={() => goToStep(c.stepIndex)}
                    >
                      Go to Section
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ) : (
          <div className="alert-ok" style={{ marginTop: '1rem' }}>
            <div className="row" style={{ gap: '.5rem' }}>
              <CheckCircle2 size={16} />
              <span>
                All Form 15 modules are complete and validated. Review the summary below and proceed
                to submit.
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid g2">
        <div className="glass reveal">
          <h3>1. Company Details</h3>
          <p style={{ marginBottom: '.4rem' }}>
            <strong>{company?.companyName || '—'}</strong> ({company?.registrationNumber || '—'})
          </p>
          <small>
            Type: {company?.companyType || '—'} &middot; Return Date:{' '}
            {company?.annualReturnDate || '—'} &middot; FYE: {company?.financialYearEnd || '—'}
          </small>
        </div>

        <div className="glass reveal">
          <h3>2 &amp; 3. Capital &amp; Shareholders</h3>
          <p style={{ marginBottom: '.4rem' }}>
            {shareCapital.length} Share Class(es) &middot; {shareholders.length} Shareholder(s)
          </p>
          <small>
            {shareCapital[0]
              ? `Primary Class: ${shareCapital[0].shareClass} (${formatNumber(
                  shareCapital[0].numberOfShares
                )} shares, Paid-Up ${formatCurrency(
                  shareCapital[0].paidUpAmount,
                  shareCapital[0].currency
                )})`
              : 'No share capital recorded'}
          </small>
        </div>

        <div className="glass reveal">
          <h3>4. Directors &amp; Secretary</h3>
          <p style={{ marginBottom: '.4rem' }}>
            {directors.length} Director(s) &middot; Secretary: {secretary?.fullName || '—'}
          </p>
          <small>
            {directors.map((d) => `${d.fullName} (${d.designation})`).join(', ') || 'No directors'}
          </small>
        </div>

        <div className="glass reveal">
          <h3>5 &amp; 6. Auditor, Accounting &amp; AGM</h3>
          <p style={{ marginBottom: '.4rem' }}>
            Auditor:{' '}
            {auditor?.auditorExempt
              ? 'Audit Exempt'
              : auditor?.firmName || '—'}
          </p>
          <small>
            AGM: {agmDetail?.agmStatus || '—'} &middot; Framework:{' '}
            {accountingRecord?.accountingFramework || '—'}
          </small>
        </div>

        <div className="glass reveal">
          <h3>7 &amp; 8. Beneficial Ownership &amp; Attachments</h3>
          <p style={{ marginBottom: '.4rem' }}>
            Beneficial Owners:{' '}
            {application?.beneficialOwnershipNotApplicable
              ? 'Declared None'
              : `${beneficialOwners.length} recorded`}
          </p>
          <small>{attachments.length} supporting document(s) uploaded to Firebase Storage</small>
        </div>

        <div className="glass reveal">
          <h3>9. Statutory Declaration</h3>
          <p style={{ marginBottom: '.4rem' }}>
            Declarant: {declaration?.declarantName || '—'} ({declaration?.declarantRole || '—'})
          </p>
          <small>Date: {declaration?.declarationDate || '—'}</small>
        </div>
      </div>

      <div className="glass reveal">
        <div className="notice">
          <strong>Submission Scope Notice:</strong> Submitting here records and locks your Form 15
          filing record inside Cloud Firestore (<code>form15Applications</code> and{' '}
          <code>submissionRecords</code>). It does not transmit directly to an external Registrar of
          Companies API unless an authorized registry integration is connected.
        </div>

        <div className="field">
          <label htmlFor="reviewNotes">Filing Review Notes (Optional)</label>
          <textarea
            id="reviewNotes"
            rows={2}
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder="Internal compliance reviewer notes for this annual return"
          />
        </div>

        <div className="actions between" style={{ marginTop: '1.2rem' }}>
          <button type="button" className="btn" onClick={prevStep} disabled={saving}>
            Previous
          </button>

          <div className="row" style={{ gap: '.75rem' }}>
            <button
              type="button"
              className="btn"
              onClick={() => saveCurrentDraft('review-submit')}
              disabled={saving}
            >
              Save Draft
            </button>
            <button
              type="button"
              className="btn btn-gold"
              disabled={saving || !readiness.isReady}
              onClick={handleSubmit}
            >
              {saving ? <span className="spinner" /> : <Send size={16} />}
              Submit Form 15 &amp; Continue to Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
