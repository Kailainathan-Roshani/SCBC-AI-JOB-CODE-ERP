import FormField from '../components/FormField';
import { COUNTRIES, YES_NO } from '../data/options';
import { calculateAnnualAmount, formatCurrency } from '../lib/formSchema';

export default function Sponsor({ data, errors = {}, onChange }) {
  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'monthlyIncome') {
      patch.annualIncome = calculateAnnualAmount(value);
    }
    onChange(patch);
  };

  const hasSponsor = data.hasSponsor === 'Yes';

  return (
    <div className="form-grid">
      <FormField label="Is this trip financially sponsored by someone else?" span2>
        <select value={data.hasSponsor} onChange={(e) => setField('hasSponsor', e.target.value)}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      {!hasSponsor ? (
        <div className="notice span-2">
          Self-funded trip selected. No sponsor details are required.
        </div>
      ) : (
        <>
          <FormField label="Sponsor Full Name" error={errors.fullName} required>
            <input
              type="text"
              value={data.fullName}
              onChange={(e) => setField('fullName', e.target.value)}
              placeholder="Full name of sponsor"
            />
          </FormField>

          <FormField label="Relationship to Applicant" error={errors.relationship} required>
            <input
              type="text"
              value={data.relationship}
              onChange={(e) => setField('relationship', e.target.value)}
              placeholder="e.g., Father, Brother, Employer"
            />
          </FormField>

          <FormField label="Sponsor Nationality" error={errors.nationality}>
            <input
              type="text"
              value={data.nationality}
              onChange={(e) => setField('nationality', e.target.value)}
              placeholder="e.g., Australian Citizen"
            />
          </FormField>

          <FormField label="Sponsor Country of Residence" error={errors.country} required>
            <select value={data.country} onChange={(e) => setField('country', e.target.value)}>
              <option value="">Select country</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Sponsor Occupation" error={errors.occupation} required>
            <input
              type="text"
              value={data.occupation}
              onChange={(e) => setField('occupation', e.target.value)}
              placeholder="e.g., Civil Engineer"
            />
          </FormField>

          <FormField label="Sponsor Employer / Business" error={errors.employer}>
            <input
              type="text"
              value={data.employer}
              onChange={(e) => setField('employer', e.target.value)}
              placeholder="Company name"
            />
          </FormField>

          <FormField label="Sponsor Monthly Income (LKR / Equivalent)" error={errors.monthlyIncome}>
            <input
              type="number"
              min="0"
              value={data.monthlyIncome}
              onChange={(e) => setField('monthlyIncome', e.target.value)}
              placeholder="e.g., 600000"
            />
          </FormField>

          <FormField label="Sponsor Annual Income (Auto-calculated)">
            <input
              type="text"
              value={data.annualIncome ? formatCurrency(data.annualIncome) : ''}
              readOnly
              placeholder="Auto-calculated"
            />
          </FormField>

          <FormField label="Sponsor Contact Number" error={errors.contact} required>
            <input
              type="tel"
              value={data.contact}
              onChange={(e) => setField('contact', e.target.value)}
              placeholder="+61 4..."
            />
          </FormField>

          <FormField label="Sponsor Email" error={errors.email}>
            <input
              type="email"
              value={data.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="sponsor@example.com"
            />
          </FormField>

          <FormField label="Scope of Support" error={errors.supportScope} required span2>
            <input
              type="text"
              value={data.supportScope}
              onChange={(e) => setField('supportScope', e.target.value)}
              placeholder="e.g., Airfare, accommodation, and daily living expenses"
            />
          </FormField>

          <FormField label="Sponsor Residential Address" error={errors.address} span2>
            <textarea
              rows={2}
              value={data.address}
              onChange={(e) => setField('address', e.target.value)}
              placeholder="Sponsor full address"
            />
          </FormField>
        </>
      )}
    </div>
  );
}
