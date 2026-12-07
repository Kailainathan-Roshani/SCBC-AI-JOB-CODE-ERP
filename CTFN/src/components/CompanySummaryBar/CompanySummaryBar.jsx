export function CompanySummaryBar({ formData, isSubmitted }) {
  const { companyDetails, financialYearDetails, noOperationDetails, directors, documents } =
    formData;

  const fySummary =
    financialYearDetails.startDate && financialYearDetails.endDate
      ? `${financialYearDetails.startDate} → ${financialYearDetails.endDate}`
      : financialYearDetails.reportingPeriod || '';

  return (
    <section className="ctfn-summary-bar" aria-label="Company Information Summary">
      <div className="ctfn-summary-item">
        <span className="ctfn-summary-label">Company Name</span>
        <span
          className={`ctfn-summary-value ${
            !companyDetails.companyName ? 'ctfn-summary-value--placeholder' : ''
          }`}
        >
          {companyDetails.companyName || 'Not specified yet'}
        </span>
      </div>

      <div className="ctfn-summary-item">
        <span className="ctfn-summary-label">Registration No.</span>
        <span
          className={`ctfn-summary-value ctfn-mono ${
            !companyDetails.registrationNumber ? 'ctfn-summary-value--placeholder' : ''
          }`}
        >
          {companyDetails.registrationNumber || 'Pending entry'}
        </span>
      </div>

      <div className="ctfn-summary-item">
        <span className="ctfn-summary-label">Reporting Period</span>
        <span
          className={`ctfn-summary-value ${!fySummary ? 'ctfn-summary-value--placeholder' : ''}`}
        >
          {fySummary || 'Awaiting financial year'}
        </span>
      </div>

      <div className="ctfn-summary-item">
        <span className="ctfn-summary-label">Filing Overview</span>
        <span className="ctfn-summary-value">
          {isSubmitted
            ? 'Finalized & Confirmed'
            : `${directors.length} Director${directors.length === 1 ? '' : 's'} · ${documents.length} Doc${documents.length === 1 ? '' : 's'}${noOperationDetails.status ? ` · ${noOperationDetails.status.split(' ')[0]}` : ''}`}
        </span>
      </div>
    </section>
  );
}
