import { FormInputField, FormTextareaField, SectionHeader } from '../shared/FormControls';
import '../../styles/formSections.css';

export function SecretaryDetails({ data, errors, onChange }) {
  return (
    <div>
      <SectionHeader
        number="05"
        title="Secretary Details"
        subtitle="Provide the appointed Company Secretary's registration and contact details."
      />

      <div className="form-grid">
        <FormInputField
          id="sec-full-name"
          label="Secretary Full Name"
          value={data.fullName}
          onChange={(val) => onChange('fullName', val)}
          placeholder="Full legal or corporate secretary name"
          error={errors.fullName}
        />

        <FormInputField
          id="sec-reg-number"
          label="Secretary Registration Number"
          value={data.registrationNumber}
          onChange={(val) => onChange('registrationNumber', val)}
          placeholder="e.g. SEC-REG-77410"
          error={errors.registrationNumber}
        />

        <FormTextareaField
          id="sec-address"
          label="Address"
          value={data.address}
          onChange={(val) => onChange('address', val)}
          placeholder="Official correspondence address"
          error={errors.address}
          fullWidth
        />

        <FormInputField
          id="sec-email"
          label="Email Address"
          type="email"
          value={data.email}
          onChange={(val) => onChange('email', val)}
          placeholder="secretary@company.com"
          error={errors.email}
        />

        <FormInputField
          id="sec-contact"
          label="Contact Number"
          type="tel"
          value={data.contactNumber}
          onChange={(val) => onChange('contactNumber', val)}
          placeholder="+1 555 456 7890"
          error={errors.contactNumber}
        />
      </div>
    </div>
  );
}
