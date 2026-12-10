import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import { createInitialFormState, formatCurrency } from '../lib/formSchema';
import { addApplication } from '../lib/firestore';
import { validateAllSections } from '../lib/validators';
import { DRAFT_STORAGE_KEY } from './VprForm';

function getDraftFromSession() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function ReviewGridSection({ title, items }) {
  return (
    <div className="glass" style={{ marginBottom: '1.1rem' }}>
      <div className="expense-head">
        <h3>{title}</h3>
      </div>
      <div className="report-grid">
        {items.map(([label, val]) => (
          <div className="report-item" key={label}>
            <small>{label}</small>
            <strong>{val === null || val === undefined || val === '' ? '—' : String(val)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FormReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const formState =
    location.state?.formState || getDraftFromSession() || createInitialFormState();

  const handleConfirmSubmit = async () => {
    const validation = validateAllSections(formState);
    if (!validation.valid) {
      setError(
        'Some required fields or the declaration are incomplete. Please return to the form to complete them.'
      );
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { id, clientCode } = await addApplication(formState);
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate(`/form/success/${encodeURIComponent(clientCode)}`, {
        state: { id, clientCode, application: formState },
      });
    } catch (err) {
      setError(err?.message || 'Unable to submit application to Firestore.');
    } finally {
      setSubmitting(false);
    }
  };

  const { personal, visa, employment, business, financial, sponsor, travelHistory, family, property, documents, declaration } = formState;

  return (
    <div className="container main">
      <div className="form-shell">
        <div className="page-heading">
          <div>
            <div className="eyebrow">Application Summary</div>
            <h1>Review Your VPR Details</h1>
            <p className="muted">Verify all 11 sections in read-only mode before final submission.</p>
          </div>
          <div className="row">
            <Link to="/form" className="btn">
              <FiArrowLeft />
              <span>Edit Form</span>
            </Link>
            <button
              type="button"
              className="btn btn-gold"
              onClick={handleConfirmSubmit}
              disabled={submitting}
            >
              <FiCheck />
              <span>{submitting ? 'Submitting...' : 'Confirm & Submit'}</span>
            </button>
          </div>
        </div>

        {error && <div className="notice">{error}</div>}

        <ReviewGridSection
          title="1. Personal Information"
          items={[
            ['Full Name', personal.fullName],
            ['Name with Initials', personal.nameWithInitials],
            ['NIC Number', personal.nic],
            ['Passport Number', personal.passport],
            ['Date of Birth / Age', `${personal.dob || '—'} (${personal.age || '—'} yrs)`],
            ['Gender / Marital Status', `${personal.gender || '—'} / ${personal.maritalStatus || '—'}`],
            ['Nationality', personal.nationality],
            ['Contact / WhatsApp', `${personal.contact || '—'} / ${personal.whatsapp || '—'}`],
            ['Email', personal.email],
            ['Province / District', `${personal.province || '—'} / ${personal.district || '—'}`],
            ['Address', personal.address],
          ]}
        />

        <ReviewGridSection
          title="2. Visa Details"
          items={[
            ['Visa Type', visa.visaType],
            ['Category', visa.category],
            ['Destination', visa.destination],
            ['Embassy', visa.embassy],
            ['Travel Window', `${visa.travelDate || '—'} to ${visa.returnDate || '—'}`],
            ['Duration', visa.duration ? `${visa.duration} days` : '—'],
            ['Applicants', visa.applicants],
            ['Previous Refusal', visa.prevRefusal === 'Yes' ? `Yes — ${visa.prevDetails}` : 'No'],
            ['Purpose', visa.purpose],
          ]}
        />

        <ReviewGridSection
          title="3. Employment"
          items={[
            ['Status', employment.status],
            ['Employer', employment.employerName],
            ['Designation', employment.designation],
            ['Monthly Salary', formatCurrency(employment.monthlySalary)],
            ['Annual Income', formatCurrency(employment.annualIncome)],
            ['Work Address', employment.workAddress],
          ]}
        />

        {(employment.status === 'Self-Employed' || employment.status === 'Business Owner') && (
          <ReviewGridSection
            title="4. Business Details"
            items={[
              ['Business Name', business.businessName],
              ['BR Number', business.regNo],
              ['Nature', business.nature],
              ['Monthly Revenue', formatCurrency(business.monthlyRevenue)],
              ['Annual Revenue', formatCurrency(business.annualRevenue)],
              ['Address', business.businessAddress],
            ]}
          />
        )}

        <ReviewGridSection
          title="5. Financial Standing"
          items={[
            ['Bank', financial.bankName],
            ['Account Holder', financial.holderName],
            ['Account No', financial.accountNo],
            ['Account Type', financial.accountType],
            ['Balance', formatCurrency(financial.balance)],
            ['Monthly / Annual Income', `${formatCurrency(financial.monthlyIncome)} / ${formatCurrency(financial.annualIncome)}`],
            ['Fixed Deposits / Savings', `${formatCurrency(financial.fixedDeposits)} / ${formatCurrency(financial.savings)}`],
          ]}
        />

        {sponsor.hasSponsor === 'Yes' && (
          <ReviewGridSection
            title="6. Sponsor Details"
            items={[
              ['Sponsor Name', sponsor.fullName],
              ['Relationship', sponsor.relationship],
              ['Country', sponsor.country],
              ['Occupation', sponsor.occupation],
              ['Annual Income', formatCurrency(sponsor.annualIncome)],
              ['Support Scope', sponsor.supportScope],
            ]}
          />
        )}

        <ReviewGridSection
          title="7. Travel History"
          items={[
            ['Previous Travel', travelHistory.hasTraveled],
            ['Countries', travelHistory.countries],
            ['Dates', travelHistory.dates],
            ['Visa Types', travelHistory.visaTypes],
            ['Stay Duration', travelHistory.stayDuration],
          ]}
        />

        <ReviewGridSection
          title="8. Family Background"
          items={[
            ['Father', family.father],
            ['Mother', family.mother],
            ['Spouse', family.spouse],
            ['Children', family.children],
            ['Members Abroad', family.membersAbroad === 'Yes' ? family.relationshipAbroad : 'No'],
          ]}
        />

        <ReviewGridSection
          title="9. Property & Assets"
          items={[
            ['Land Ownership', property.landOwnership],
            ['House Ownership', property.houseOwnership],
            ['Vehicle Ownership', property.vehicleOwnership],
            ['Estimated Value', formatCurrency(property.estimatedValue)],
            ['Details', property.details],
            ['Other Assets', property.otherAssets],
          ]}
        />

        <ReviewGridSection
          title="10. Documents & 11. Declaration"
          items={[
            ['Attached Files', `${documents.length} file(s)`],
            ['Declaration Accepted', declaration.accepted ? 'Yes' : 'No'],
            ['Signature', declaration.signature],
          ]}
        />
      </div>
    </div>
  );
}
