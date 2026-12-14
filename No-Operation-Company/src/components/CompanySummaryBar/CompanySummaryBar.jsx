import '../../styles/formSections.css';

export function CompanySummaryBar({ formData, isSubmitted }) {
  const { companyDetails, financialYearDetails, noOperationDetails, directors, documents } =
    formData;

  const fySummary =
    financialYearDetails.startDate && financialYearDetails.endDate
      ? `${financialYearDetails.startDate} → ${financialYearDetails.endDate}`
      : financialYearDetails.reportingPeriod || '';

  return (
    <section className="glass summary-bar" aria-label="Company Information Summary">
      <div className="summary-item">
        <span className="summary-label">Company Name</span>
        <span className={`summary-value ${!companyDetails.companyName ? 'placeholder' : ''}`}>
          {companyDetails.companyName || 'Not specified yet'}
        </span>
      </div>

      <div className="summary-item">
        <span className="summary-label">Registration No.</span>
        <span
          className={`summary-value ctfn-mono ${
            !companyDetails.registrationNumber ? 'placeholder' : ''
          }`}
        >
          {companyDetails.registrationNumber || 'Pending entry'}
        </span>
      </div>

      <div className="summary-item">
        <span className="summary-label">Reporting Period</span>
        <span className={`summary-value ${!fySummary ? 'placeholder' : ''}`}>
          {fySummary || 'Awaiting financial year'}
        </span>
      </div>

      <div className="summary-item">
        <span className="summary-label">Filing Overview</span>
        <span className="summary-value">
          {isSubmitted
            ? 'Finalized & Confirmed'
            : `${directors.length} Director${directors.length === 1 ? '' : 's'} · ${documents.length} Doc${documents.length === 1 ? '' : 's'}${noOperationDetails.status ? ` · ${noOperationDetails.status.split(' ')[0]}` : ''}`}
        </span>
      </div>
    </section>
  );
}
