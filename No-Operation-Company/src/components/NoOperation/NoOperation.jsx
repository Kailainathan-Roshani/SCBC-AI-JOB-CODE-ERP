import { FORM_OPTIONS } from '../../config/formSchema';
import {
  FormInputField,
  FormSelectField,
  FormTextareaField,
  SectionHeader,
} from '../shared/FormControls';
import '../../styles/formSections.css';

export function NoOperation({ data, errors, onChange }) {
  return (
    <div>
      <SectionHeader
        number="03"
        title="No Operation Details"
        subtitle="Provide the company's dormancy classification, period of inactivity, and supporting rationale."
      />

      <div className="form-grid">
        <FormSelectField
          id="noop-status"
          label="No Operation Status"
          value={data.status}
          onChange={(val) => onChange('status', val)}
          options={FORM_OPTIONS.noOperationStatuses}
          placeholder="Select non-operation status"
          error={errors.status}
        />

        <FormInputField
          id="noop-period"
          label="Period of Non-Operation"
          value={data.periodOfNonOperation}
          onChange={(val) => onChange('periodOfNonOperation', val)}
          placeholder="e.g. 01 Jan 2025 to 31 Dec 2025 (12 Months)"
          error={errors.periodOfNonOperation}
        />

        <FormSelectField
          id="noop-reason"
          label="Reason for Non-Operation"
          value={data.reason}
          onChange={(val) => onChange('reason', val)}
          options={FORM_OPTIONS.nonOperationReasons}
          placeholder="Select primary reason"
          error={errors.reason}
        />

        <FormSelectField
          id="noop-activity-status"
          label="Business Activity Status"
          value={data.businessActivityStatus}
          onChange={(val) => onChange('businessActivityStatus', val)}
          options={FORM_OPTIONS.businessActivityStatuses}
          placeholder="Select activity status"
          error={errors.businessActivityStatus}
        />

        <FormTextareaField
          id="noop-explanation"
          label="Supporting Explanation"
          value={data.supportingExplanation}
          onChange={(val) => onChange('supportingExplanation', val)}
          placeholder="Provide a concise corporate explanation confirming zero commercial transactions, trading activity, or operational revenue during the specified period."
          hint="Minimum 10 characters"
          error={errors.supportingExplanation}
          fullWidth
        />
      </div>
    </div>
  );
}
