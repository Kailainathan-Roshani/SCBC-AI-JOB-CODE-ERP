import { FormInputField, SectionHeader } from '../shared/FormControls';
import '../../styles/formSections.css';

export function FinancialYear({ data, errors, onChange }) {
  const handleDateChange = (field, value) => {
    onChange(field, value);

    const nextStart = field === 'startDate' ? value : data.startDate;
    const nextEnd = field === 'endDate' ? value : data.endDate;

    if (nextStart && nextEnd && !data.reportingPeriod) {
      const startYear = new Date(nextStart).getFullYear();
      const endYear = new Date(nextEnd).getFullYear();
      if (!Number.isNaN(startYear) && !Number.isNaN(endYear)) {
        const computed = startYear === endYear ? `FY ${startYear}` : `FY ${startYear}/${endYear}`;
        onChange('reportingPeriod', computed);
      }
    }
  };

  return (
    <div>
      <SectionHeader
        number="02"
        title="Financial Year Details"
        subtitle="Specify the exact financial year boundaries and reporting period covered by this CTFN filing."
      />

      <div className="form-grid">
        <FormInputField
          id="fy-start-date"
          label="Financial Year Start Date"
          type="date"
          value={data.startDate}
          onChange={(val) => handleDateChange('startDate', val)}
          error={errors.startDate}
        />

        <FormInputField
          id="fy-end-date"
          label="Financial Year End Date"
          type="date"
          min={data.startDate || undefined}
          value={data.endDate}
          onChange={(val) => handleDateChange('endDate', val)}
          error={errors.endDate}
        />

        <FormInputField
          id="fy-reporting-period"
          label="Relevant Reporting Period"
          value={data.reportingPeriod}
          onChange={(val) => onChange('reportingPeriod', val)}
          placeholder="e.g. FY 2025/2026 (01 Apr 2025 – 31 Mar 2026)"
          hint="Auto-suggested from dates or enter custom period"
          error={errors.reportingPeriod}
          fullWidth
        />
      </div>
    </div>
  );
}
