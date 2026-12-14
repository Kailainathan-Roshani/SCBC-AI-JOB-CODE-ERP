import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { FORM_OPTIONS } from '../../config/formSchema';
import {
  FieldError,
  FormInputField,
  FormSelectField,
  SectionHeader,
} from '../shared/FormControls';
import '../../styles/formSections.css';

export function Declaration({ data, errors, onChange }) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  return (
    <div>
      <SectionHeader
        number="07"
        title="Declaration"
        subtitle="Execute the formal corporate declaration confirming accuracy and non-operation status."
      />

      <div className="declaration-box">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '.5rem',
            color: 'var(--gold)',
            fontWeight: 700,
            marginBottom: '.5rem',
          }}
        >
          <ShieldAlert size={17} />
          <span>Formal Declaration Statement</span>
        </div>
        <p style={{ marginBottom: 0 }}>{data.statement}</p>
      </div>

      <div className="form-grid">
        <FormInputField
          id="dec-person-name"
          label="Authorized Person Name"
          value={data.authorizedPersonName}
          onChange={(val) => onChange('authorizedPersonName', val)}
          placeholder="Full name of signing officer"
          error={errors.authorizedPersonName}
        />

        <FormSelectField
          id="dec-designation"
          label="Designation"
          value={data.designation}
          onChange={(val) => onChange('designation', val)}
          options={FORM_OPTIONS.designations}
          placeholder="Select corporate capacity"
          error={errors.designation}
        />

        <FormInputField
          id="dec-date"
          label="Declaration Date"
          type="date"
          max={today}
          value={data.declarationDate}
          onChange={(val) => onChange('declarationDate', val)}
          error={errors.declarationDate}
        />

        <div className="field field-full">
          <label className="check" htmlFor="dec-confirm-checkbox">
            <input
              id="dec-confirm-checkbox"
              type="checkbox"
              checked={Boolean(data.confirmed)}
              onChange={(e) => onChange('confirmed', e.target.checked)}
            />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '.94rem' }}>
                Confirmation &amp; Authorization
              </div>
              <small style={{ display: 'block', marginTop: 2 }}>
                I confirm that I am duly authorized to submit this CTFN No Operation declaration and
                verify that all submitted information and attachments are accurate.
              </small>
            </div>
          </label>
          <FieldError message={errors.confirmed} />
        </div>
      </div>
    </div>
  );
}
