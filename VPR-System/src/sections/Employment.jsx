import FormField from '../components/FormField';
import { EMPLOYMENT_STATUSES } from '../data/options';
import { calculateAnnualAmount, formatCurrency } from '../lib/formSchema';

export default function Employment({ data, errors = {}, onChange }) {
  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'monthlySalary') {
      patch.annualIncome = calculateAnnualAmount(value);
    }
    onChange(patch);
  };

  const isEmployed = data.status === 'Employed';

  return (
    <div className="form-grid">
      <FormField label="Current Employment Status" error={errors.status} required span2>
        <select value={data.status} onChange={(e) => setField('status', e.target.value)}>
          {EMPLOYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Employer / Organization Name" error={errors.employerName} required={isEmployed}>
        <input
          type="text"
          value={data.employerName}
          onChange={(e) => setField('employerName', e.target.value)}
          placeholder="Company or institution name"
        />
      </FormField>

      <FormField label="Designation / Job Title" error={errors.designation} required={isEmployed}>
        <input
          type="text"
          value={data.designation}
          onChange={(e) => setField('designation', e.target.value)}
          placeholder="e.g., Senior Software Engineer"
        />
      </FormField>

      <FormField label="Department / Division" error={errors.department}>
        <input
          type="text"
          value={data.department}
          onChange={(e) => setField('department', e.target.value)}
          placeholder="e.g., Engineering"
        />
      </FormField>

      <FormField label="Employment Start Date" error={errors.startDate}>
        <input
          type="date"
          value={data.startDate}
          onChange={(e) => setField('startDate', e.target.value)}
        />
      </FormField>

      <FormField label="Work Telephone" error={errors.workPhone}>
        <input
          type="tel"
          value={data.workPhone}
          onChange={(e) => setField('workPhone', e.target.value)}
          placeholder="e.g., +94 11 234 5678"
        />
      </FormField>

      <FormField label="Supervisor / HR Contact Name" error={errors.supervisorName}>
        <input
          type="text"
          value={data.supervisorName}
          onChange={(e) => setField('supervisorName', e.target.value)}
          placeholder="Manager or HR Officer"
        />
      </FormField>

      <FormField label="Monthly Salary (LKR)" error={errors.monthlySalary} required={isEmployed}>
        <input
          type="number"
          min="0"
          value={data.monthlySalary}
          onChange={(e) => setField('monthlySalary', e.target.value)}
          placeholder="e.g., 250000"
        />
      </FormField>

      <FormField label="Annual Employment Income (Auto-calculated)" hint="Monthly Salary × 12">
        <input
          type="text"
          value={data.annualIncome ? formatCurrency(data.annualIncome) : ''}
          readOnly
          placeholder="Auto-calculated"
        />
      </FormField>

      <FormField label="Work Address" error={errors.workAddress} span2>
        <textarea
          rows={2}
          value={data.workAddress}
          onChange={(e) => setField('workAddress', e.target.value)}
          placeholder="Official workplace address"
        />
      </FormField>
    </div>
  );
}
