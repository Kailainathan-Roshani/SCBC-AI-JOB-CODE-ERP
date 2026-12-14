import { useState } from 'react';
import { FORM_OPTIONS } from '../../config/formSchema';
import {
  FormInputField,
  FormSelectField,
  FormTextareaField,
  SectionHeader,
} from '../shared/FormControls';
import '../../styles/formSections.css';

export function CompanyDetails({ data, errors, onChange }) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  return (
    <div>
      <SectionHeader
        number="01"
        title="Company Details"
        subtitle="Enter official corporate identification, incorporation date, and registered contact particulars."
        showSchemaNotice
      />

      <div className="form-grid">
        <FormInputField
          id="company-reg-number"
          label="Company Registration Number"
          value={data.registrationNumber}
          onChange={(val) => onChange('registrationNumber', val)}
          placeholder="e.g. CRN-2021-008492"
          error={errors.registrationNumber}
        />

        <FormInputField
          id="company-name"
          label="Company Name"
          value={data.companyName}
          onChange={(val) => onChange('companyName', val)}
          placeholder="Registered legal entity name"
          error={errors.companyName}
        />

        <FormSelectField
          id="company-type"
          label="Company Type"
          value={data.companyType}
          onChange={(val) => onChange('companyType', val)}
          options={FORM_OPTIONS.companyTypes}
          placeholder="Select corporate structure"
          error={errors.companyType}
        />

        <FormInputField
          id="company-incorporation-date"
          label="Date of Incorporation"
          type="date"
          max={today}
          value={data.dateOfIncorporation}
          onChange={(val) => onChange('dateOfIncorporation', val)}
          error={errors.dateOfIncorporation}
        />

        <FormTextareaField
          id="company-address"
          label="Registered Office Address"
          value={data.registeredOfficeAddress}
          onChange={(val) => onChange('registeredOfficeAddress', val)}
          placeholder="Suite, building, street, city, postal code, country"
          error={errors.registeredOfficeAddress}
          fullWidth
        />

        <FormInputField
          id="company-email"
          label="Email Address"
          type="email"
          value={data.email}
          onChange={(val) => onChange('email', val)}
          placeholder="compliance@company.com"
          error={errors.email}
        />

        <FormInputField
          id="company-contact"
          label="Contact Number"
          type="tel"
          value={data.contactNumber}
          onChange={(val) => onChange('contactNumber', val)}
          placeholder="+1 555 234 5678"
          error={errors.contactNumber}
        />
      </div>
    </div>
  );
}
