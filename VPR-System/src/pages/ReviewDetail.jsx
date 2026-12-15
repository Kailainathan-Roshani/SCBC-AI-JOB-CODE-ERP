import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiFileText } from 'react-icons/fi';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import UploadCard from '../components/UploadCard';
import { REVIEW_STATUSES } from '../data/options';
import { formatCurrency, formatDateValue } from '../lib/formSchema';
import { getApplication, updateApplication } from '../lib/firestore';

function DetailPanel({ title, entries }) {
  return (
    <div className="glass" style={{ marginBottom: '1.1rem' }}>
      <div className="expense-head">
        <h3>{title}</h3>
      </div>
      <div className="report-grid">
        {entries.map(([label, val]) => (
          <div className="report-item" key={label}>
            <small>{label}</small>
            <strong>{val === null || val === undefined || val === '' ? '—' : String(val)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReviewDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [employeeRemarks, setEmployeeRemarks] = useState('');
  const [status, setStatus] = useState('Under Review');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getApplication(id)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setError('Application not found.');
          setLoading(false);
          return;
        }
        setApplication(data);
        setReviewerName(data.reviewerName || '');
        setEmployeeRemarks(data.employeeRemarks || '');
        setStatus(
          REVIEW_STATUSES.includes(data.status) ? data.status : 'Under Review'
        );
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load application.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveAndGenerate = async (e) => {
    e.preventDefault();
    if (!reviewerName.trim()) {
      setError('Please enter Employee / Reviewer Name before saving.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await updateApplication(
        id,
        {
          reviewerName: reviewerName.trim(),
          employeeRemarks: employeeRemarks.trim(),
          status,
        },
        application
      );
      navigate(`/report/${id}`);
    } catch (err) {
      setError(err?.message || 'Failed to save review updates.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container main">
        <div className="glass empty-state">
          <h4>Loading Application Details</h4>
          <p>Fetching VPR submission from Firestore...</p>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="container main">
        <div className="glass empty-state">
          <h4>Application Unavailable</h4>
          <p>{error || 'Record not found.'}</p>
          <Link to="/review" className="btn btn-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const {
    clientCode,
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
    <div className="container main">
      <div className="form-shell">
        <div className="page-heading">
          <div>
            <div className="eyebrow">Employee Assessment</div>
            <h1>
              {clientCode} — {personal.fullName || 'Applicant'}
            </h1>
            <div className="row" style={{ marginTop: '.4rem' }}>
              <StatusBadge status={application.status} />
              <small className="muted">
                Submitted {formatDateValue(application.submittedAt || declaration.submittedAt)}
              </small>
            </div>
          </div>

          <div className="row">
            <Link to="/review" className="btn">
              <FiArrowLeft />
              <span>Dashboard</span>
            </Link>
            <Link to={`/report/${id}`} className="btn">
              <FiFileText />
              <span>View Report</span>
            </Link>
          </div>
        </div>

        {error && <div className="notice">{error}</div>}

        <DetailPanel
          title="1. Personal Information"
          entries={[
            ['Full Name', personal.fullName],
            ['Name with Initials', personal.nameWithInitials],
            ['NIC', personal.nic],
            ['Passport', personal.passport],
            ['DOB / Age', `${personal.dob || '—'} (${personal.age || '—'} yrs)`],
            ['Gender / Marital Status', `${personal.gender || '—'} / ${personal.maritalStatus || '—'}`],
            ['Nationality', personal.nationality],
            ['Contact / WhatsApp', `${personal.contact || '—'} / ${personal.whatsapp || '—'}`],
            ['Email', personal.email],
            ['Province / District', `${personal.province || '—'} / ${personal.district || '—'}`],
            ['Address', personal.address],
          ]}
        />

        <DetailPanel
          title="2. Visa Details"
          entries={[
            ['Visa Type', visa.visaType],
            ['Category', visa.category],
            ['Destination', visa.destination],
            ['Embassy', visa.embassy],
            ['Travel Window', `${visa.travelDate || '—'} to ${visa.returnDate || '—'}`],
            ['Duration', visa.duration ? `${visa.duration} days` : '—'],
            ['Applicants', visa.applicants],
            ['Previous Refusal', visa.prevRefusal === 'Yes' ? visa.prevDetails : 'No'],
            ['Purpose', visa.purpose],
          ]}
        />

        <DetailPanel
          title="3. Employment"
          entries={[
            ['Status', employment?.status],
            ['Employer', employment?.employerName],
            ['Designation', employment?.designation],
            ['Department', employment?.department],
            ['Work Phone', employment?.workPhone],
            ['Monthly Salary', formatCurrency(employment?.monthlySalary)],
            ['Annual Income', formatCurrency(employment?.annualIncome)],
            ['Work Address', employment?.workAddress],
          ]}
        />

        {business && (
          <DetailPanel
            title="4. Business Details"
            entries={[
              ['Business Name', business.businessName],
              ['BR Number', business.regNo],
              ['Nature', business.nature],
              ['Ownership %', business.ownershipPct],
              ['Monthly Revenue', formatCurrency(business.monthlyRevenue)],
              ['Annual Revenue', formatCurrency(business.annualRevenue)],
              ['Business Address', business.businessAddress],
            ]}
          />
        )}

        <DetailPanel
          title="5. Financial Standing"
          entries={[
            ['Bank Name', financial.bankName],
            ['Account Holder', financial.holderName],
            ['Account No', financial.accountNo],
            ['Account Type', financial.accountType],
            ['Balance', formatCurrency(financial.balance)],
            ['Monthly Income', formatCurrency(financial.monthlyIncome)],
            ['Annual Income', formatCurrency(financial.annualIncome)],
            ['Fixed Deposits / Savings', `${formatCurrency(financial.fixedDeposits)} / ${formatCurrency(financial.savings)}`],
            ['Other Sources', financial.otherSources],
          ]}
        />

        {sponsor && (
          <DetailPanel
            title="6. Sponsor Details"
            entries={[
              ['Sponsor Name', sponsor.fullName],
              ['Relationship', sponsor.relationship],
              ['Country', sponsor.country],
              ['Occupation', sponsor.occupation],
              ['Annual Income', formatCurrency(sponsor.annualIncome)],
              ['Contact / Email', `${sponsor.contact || '—'} / ${sponsor.email || '—'}`],
              ['Support Scope', sponsor.supportScope],
            ]}
          />
        )}

        <DetailPanel
          title="7. Travel History"
          entries={[
            ['Previous Travel', travelHistory.hasTraveled],
            ['Countries', travelHistory.countries],
            ['Dates', travelHistory.dates],
            ['Visa Types', travelHistory.visaTypes],
            ['Approval / Refusal', travelHistory.approvalRefusal],
            ['Stay Duration', travelHistory.stayDuration],
          ]}
        />

        <DetailPanel
          title="8. Family Background"
          entries={[
            ['Father', family.father],
            ['Mother', family.mother],
            ['Spouse', family.spouse],
            ['Children', family.children],
            ['Members Abroad', family.membersAbroad],
            ['Relationship Abroad', family.relationshipAbroad],
          ]}
        />

        <DetailPanel
          title="9. Property & Assets"
          entries={[
            ['Land Ownership', property.landOwnership],
            ['House Ownership', property.houseOwnership],
            ['Vehicle Ownership', property.vehicleOwnership],
            ['Estimated Value', formatCurrency(property.estimatedValue)],
            ['Details', property.details],
            ['Other Assets', property.otherAssets],
          ]}
        />

        <div className="glass" style={{ marginBottom: '1.1rem' }}>
          <div className="expense-head">
            <h3>10. Attached Documents ({documents.length})</h3>
          </div>
          {documents.length === 0 ? (
            <p className="muted">No supporting documents were uploaded with this application.</p>
          ) : (
            <div className="document-grid">
              {documents.map((docItem, idx) => (
                <UploadCard
                  key={`${docItem.storagePath || docItem.fileName}-${idx}`}
                  docType={docItem.docType}
                  uploadedDoc={docItem}
                  readOnly
                />
              ))}
            </div>
          )}
        </div>

        <DetailPanel
          title="11. Declaration"
          entries={[
            ['Accepted', declaration.accepted ? 'Yes' : 'No'],
            ['Signature', declaration.signature],
            ['Submitted At', formatDateValue(declaration.submittedAt)],
          ]}
        />

        <form className="glass" onSubmit={handleSaveAndGenerate}>
          <div className="expense-head">
            <h3>Employee Review &amp; Decision</h3>
            <StatusBadge status={status} />
          </div>

          <div className="form-grid">
            <FormField label="Employee / Reviewer Name" required>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Enter assessing officer name"
              />
            </FormField>

            <FormField label="Decision Status" required>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {REVIEW_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Employee Remarks & Assessment Notes" span2>
              <textarea
                rows={4}
                value={employeeRemarks}
                onChange={(e) => setEmployeeRemarks(e.target.value)}
                placeholder="Document verification findings, financial sufficiency notes, and recommendation..."
              />
            </FormField>
          </div>

          <div className="form-actions">
            <Link to="/review" className="btn">
              Cancel
            </Link>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              <FiCheckCircle />
              <span>{saving ? 'Saving...' : 'Save & Generate Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
