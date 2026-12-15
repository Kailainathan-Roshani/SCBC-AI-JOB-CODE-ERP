import StatusBadge from './StatusBadge';
import { formatCurrency, formatDateValue } from '../lib/formSchema';

function ReportItem({ label, value, span2 = false }) {
  const display =
    value === null || value === undefined || value === '' ? '—' : String(value);
  return (
    <div className={`report-item${span2 ? ' span-2' : ''}`}>
      <small>{label}</small>
      <strong>{display}</strong>
    </div>
  );
}

export default function ReportPaper({ application }) {
  if (!application) return null;

  const {
    clientCode,
    status = 'Pending',
    submittedAt,
    reviewedAt,
    reviewerName,
    employeeRemarks,
    personal = {},
    visa = {},
    employment = {},
    business = null,
    financial = {},
    sponsor = null,
    travelHistory = {},
    family = {},
    property = {},
    documents = [],
    declaration = {},
  } = application;

  return (
    <article className="report-paper" id="report-paper">
      <div className="report-title row between">
        <div className="row">
          <span className="brand-mark">VPR</span>
          <div>
            <h2>Visa Purpose Report</h2>
            <p className="muted">Official Applicant Assessment &amp; Financial Summary</p>
          </div>
        </div>
        <div className="row">
          <span className="badge gold">{clientCode || 'DRAFT'}</span>
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="report-meta">
        <div className="report-item">
          <small>Client Name</small>
          <strong>{personal.fullName || '—'}</strong>
        </div>
        <div className="report-item">
          <small>Passport / NIC</small>
          <strong>
            {personal.passport || '—'} / {personal.nic || '—'}
          </strong>
        </div>
        <div className="report-item">
          <small>Submitted Date</small>
          <strong>{formatDateValue(submittedAt || declaration.submittedAt)}</strong>
        </div>
        <div className="report-item">
          <small>Review Status</small>
          <strong>{status}</strong>
        </div>
      </div>

      <section className="report-block">
        <h3>1. Personal Information</h3>
        <div className="report-grid">
          <ReportItem label="Full Name" value={personal.fullName} />
          <ReportItem label="Name with Initials" value={personal.nameWithInitials} />
          <ReportItem label="NIC Number" value={personal.nic} />
          <ReportItem label="Passport Number" value={personal.passport} />
          <ReportItem label="Date of Birth" value={personal.dob} />
          <ReportItem label="Age" value={personal.age ? `${personal.age} years` : '—'} />
          <ReportItem label="Gender" value={personal.gender} />
          <ReportItem label="Marital Status" value={personal.maritalStatus} />
          <ReportItem label="Nationality" value={personal.nationality} />
          <ReportItem label="Contact Number" value={personal.contact} />
          <ReportItem label="WhatsApp" value={personal.whatsapp} />
          <ReportItem label="Email" value={personal.email} />
          <ReportItem label="Province / District" value={`${personal.province || '—'} / ${personal.district || '—'}`} />
          <ReportItem label="Residential Address" value={personal.address} />
        </div>
      </section>

      <section className="report-block">
        <h3>2. Visa &amp; Travel Details</h3>
        <div className="report-grid">
          <ReportItem label="Visa Type" value={visa.visaType} />
          <ReportItem label="Visa Category" value={visa.category} />
          <ReportItem label="Destination Country" value={visa.destination} />
          <ReportItem label="Embassy / High Commission" value={visa.embassy} />
          <ReportItem label="Application Date" value={visa.applicationDate} />
          <ReportItem label="Travel Window" value={`${visa.travelDate || '—'} to ${visa.returnDate || '—'}`} />
          <ReportItem label="Duration" value={visa.duration ? `${visa.duration} days` : '—'} />
          <ReportItem label="Applicants Count" value={visa.applicants} />
          <ReportItem label="Previous Refusal" value={visa.prevRefusal} />
          <ReportItem label="Purpose of Travel" value={visa.purpose} />
          {visa.prevRefusal === 'Yes' && (
            <ReportItem label="Previous Refusal Details" value={visa.prevDetails} />
          )}
        </div>
      </section>

      <section className="report-block">
        <h3>3. Employment Information</h3>
        <div className="report-grid">
          <ReportItem label="Employment Status" value={employment?.status} />
          <ReportItem label="Employer / Organization" value={employment?.employerName} />
          <ReportItem label="Designation" value={employment?.designation} />
          <ReportItem label="Department" value={employment?.department} />
          <ReportItem label="Work Phone" value={employment?.workPhone} />
          <ReportItem label="Start Date" value={employment?.startDate} />
          <ReportItem label="Monthly Salary" value={formatCurrency(employment?.monthlySalary)} />
          <ReportItem label="Annual Income" value={formatCurrency(employment?.annualIncome)} />
          <ReportItem label="Supervisor Name" value={employment?.supervisorName} />
          <ReportItem label="Work Address" value={employment?.workAddress} />
        </div>
      </section>

      {business && (
        <section className="report-block">
          <h3>4. Business Details</h3>
          <div className="report-grid">
            <ReportItem label="Business Name" value={business.businessName} />
            <ReportItem label="Registration No" value={business.regNo} />
            <ReportItem label="Registration Date" value={business.regDate} />
            <ReportItem label="Nature of Business" value={business.nature} />
            <ReportItem label="Ownership %" value={business.ownershipPct ? `${business.ownershipPct}%` : '—'} />
            <ReportItem label="Employees Count" value={business.employeesCount} />
            <ReportItem label="Monthly Revenue" value={formatCurrency(business.monthlyRevenue)} />
            <ReportItem label="Annual Revenue" value={formatCurrency(business.annualRevenue)} />
            <ReportItem label="Business Address" value={business.businessAddress} />
          </div>
        </section>
      )}

      <section className="report-block">
        <h3>5. Financial Standing</h3>
        <div className="report-grid">
          <ReportItem label="Bank Name" value={financial.bankName} />
          <ReportItem label="Account Holder" value={financial.holderName} />
          <ReportItem label="Account Number" value={financial.accountNo} />
          <ReportItem label="Account Type" value={financial.accountType} />
          <ReportItem label="Current Balance" value={formatCurrency(financial.balance)} />
          <ReportItem label="Monthly Income" value={formatCurrency(financial.monthlyIncome)} />
          <ReportItem label="Annual Income" value={formatCurrency(financial.annualIncome)} />
          <ReportItem label="Fixed Deposits" value={formatCurrency(financial.fixedDeposits)} />
          <ReportItem label="Total Savings" value={formatCurrency(financial.savings)} />
          <ReportItem label="Other Income Sources" value={financial.otherSources} />
          <ReportItem label="Property Ownership Note" value={financial.propertyOwnership} />
        </div>
      </section>

      {sponsor && (
        <section className="report-block">
          <h3>6. Sponsor Details</h3>
          <div className="report-grid">
            <ReportItem label="Sponsor Full Name" value={sponsor.fullName} />
            <ReportItem label="Relationship" value={sponsor.relationship} />
            <ReportItem label="Nationality" value={sponsor.nationality} />
            <ReportItem label="Country of Residence" value={sponsor.country} />
            <ReportItem label="Occupation" value={sponsor.occupation} />
            <ReportItem label="Employer" value={sponsor.employer} />
            <ReportItem label="Sponsor Annual Income" value={formatCurrency(sponsor.annualIncome)} />
            <ReportItem label="Contact / Email" value={`${sponsor.contact || '—'} / ${sponsor.email || '—'}`} />
            <ReportItem label="Scope of Support" value={sponsor.supportScope} />
            <ReportItem label="Sponsor Address" value={sponsor.address} />
          </div>
        </section>
      )}

      <section className="report-block">
        <h3>7. Travel History</h3>
        <div className="report-grid">
          <ReportItem label="Previous International Travel" value={travelHistory.hasTraveled || 'No'} />
          <ReportItem label="Countries Visited" value={travelHistory.countries} />
          <ReportItem label="Travel Dates" value={travelHistory.dates} />
          <ReportItem label="Visa Types Held" value={travelHistory.visaTypes} />
          <ReportItem label="Approval / Refusal Record" value={travelHistory.approvalRefusal} />
          <ReportItem label="Stay Duration" value={travelHistory.stayDuration} />
        </div>
      </section>

      <section className="report-block">
        <h3>8. Family Background</h3>
        <div className="report-grid">
          <ReportItem label="Father" value={family.father} />
          <ReportItem label="Mother" value={family.mother} />
          <ReportItem label="Spouse" value={family.spouse} />
          <ReportItem label="Children" value={family.children} />
          <ReportItem label="Family Members Abroad" value={family.membersAbroad} />
          <ReportItem label="Relationship Abroad" value={family.relationshipAbroad} />
        </div>
      </section>

      <section className="report-block">
        <h3>9. Property &amp; Assets</h3>
        <div className="report-grid">
          <ReportItem label="Land Ownership" value={property.landOwnership} />
          <ReportItem label="House Ownership" value={property.houseOwnership} />
          <ReportItem label="Vehicle Ownership" value={property.vehicleOwnership} />
          <ReportItem label="Estimated Total Value" value={formatCurrency(property.estimatedValue)} />
          <ReportItem label="Property Details" value={property.details} />
          <ReportItem label="Other Assets" value={property.otherAssets} />
        </div>
      </section>

      <section className="report-block">
        <h3>10. Supporting Documents ({documents.length})</h3>
        {documents.length === 0 ? (
          <p className="muted">No supporting documents attached.</p>
        ) : (
          <div className="report-grid">
            {documents.map((d, idx) => (
              <div className="report-item" key={`${d.storagePath || d.fileName}-${idx}`}>
                <small>{d.docType || 'Supporting Document'}</small>
                <strong>{d.fileName}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      {(reviewerName || employeeRemarks || reviewedAt) && (
        <section className="report-block">
          <h3>Employee Assessment &amp; Remarks</h3>
          <div className="report-grid">
            <ReportItem label="Reviewer Name" value={reviewerName} />
            <ReportItem label="Reviewed Date" value={formatDateValue(reviewedAt)} />
            <ReportItem label="Decision Status" value={status} />
            <ReportItem label="Employee Remarks" value={employeeRemarks} />
          </div>
        </section>
      )}

      <div className="report-disclaimer">
        <strong>Declaration &amp; Disclaimer:</strong> The applicant certifies that all
        information and supporting documentation provided in this Visa Purpose Report
        (VPR) are true, complete, and accurate. This report is compiled for visa
        assessment and supporting financial/purpose verification purposes.
      </div>

      <div className="report-signatures">
        <div className="sig-box">
          <div className="sig-line" />
          <strong>{declaration.signature || personal.fullName || 'Applicant'}</strong>
          <small className="muted">Applicant Signature</small>
        </div>
        <div className="sig-box">
          <div className="sig-line" />
          <strong>{reviewerName || 'Pending Review'}</strong>
          <small className="muted">Reviewer / Assessing Officer</small>
        </div>
        <div className="sig-box">
          <div className="sig-line" />
          <strong>{clientCode || 'VPR Reference'}</strong>
          <small className="muted">Date: {formatDateValue(reviewedAt || submittedAt || declaration.submittedAt)}</small>
        </div>
      </div>
    </article>
  );
}
