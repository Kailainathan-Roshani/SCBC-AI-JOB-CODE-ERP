import FormField from '../components/FormField';
import { calculateAnnualAmount, formatCurrency } from '../lib/formSchema';

export default function Business({ data, employmentStatus, errors = {}, onChange }) {
  const active =
    employmentStatus === 'Self-Employed' || employmentStatus === 'Business Owner';

  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'monthlyRevenue') {
      patch.annualRevenue = calculateAnnualAmount(value);
    }
    onChange(patch);
  };

  if (!active) {
    return (
      <div className="notice">
        Business details are only required when Employment Status is{' '}
        <strong>Self-Employed</strong> or <strong>Business Owner</strong>. Current status:{' '}
        <strong>{employmentStatus || 'Not Selected'}</strong>. You can proceed to the next section.
      </div>
    );
  }

  return (
    <div className="form-grid">
      <FormField label="Business / Trade Name" error={errors.businessName} required>
        <input
          type="text"
          value={data.businessName}
          onChange={(e) => setField('businessName', e.target.value)}
          placeholder="Registered business name"
        />
      </FormField>

      <FormField label="Business Registration (BR) Number" error={errors.regNo} required>
        <input
          type="text"
          value={data.regNo}
          onChange={(e) => setField('regNo', e.target.value)}
          placeholder="e.g., PV 00123456"
        />
      </FormField>

      <FormField label="Registration Date" error={errors.regDate}>
        <input
          type="date"
          value={data.regDate}
          onChange={(e) => setField('regDate', e.target.value)}
        />
      </FormField>

      <FormField label="Nature of Business" error={errors.nature} required>
        <input
          type="text"
          value={data.nature}
          onChange={(e) => setField('nature', e.target.value)}
          placeholder="e.g., IT Consultancy / Export Trading"
        />
      </FormField>

      <FormField label="Ownership Percentage (%)" error={errors.ownershipPct}>
        <input
          type="number"
          min="1"
          max="100"
          value={data.ownershipPct}
          onChange={(e) => setField('ownershipPct', e.target.value)}
        />
      </FormField>

      <FormField label="Number of Employees" error={errors.employeesCount}>
        <input
          type="number"
          min="0"
          value={data.employeesCount}
          onChange={(e) => setField('employeesCount', e.target.value)}
          placeholder="e.g., 12"
        />
      </FormField>

      <FormField label="Monthly Business Revenue / Profit (LKR)" error={errors.monthlyRevenue} required>
        <input
          type="number"
          min="0"
          value={data.monthlyRevenue}
          onChange={(e) => setField('monthlyRevenue', e.target.value)}
          placeholder="e.g., 450000"
        />
      </FormField>

      <FormField label="Annual Business Revenue (Auto-calculated)" hint="Monthly Revenue × 12">
        <input
          type="text"
          value={data.annualRevenue ? formatCurrency(data.annualRevenue) : ''}
          readOnly
          placeholder="Auto-calculated"
        />
      </FormField>

      <FormField label="Business Address" error={errors.businessAddress} required span2>
        <textarea
          rows={2}
          value={data.businessAddress}
          onChange={(e) => setField('businessAddress', e.target.value)}
          placeholder="Registered business address"
        />
      </FormField>
    </div>
  );
}
