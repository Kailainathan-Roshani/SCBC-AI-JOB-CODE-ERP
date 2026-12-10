import DynamicList from '../components/DynamicList.jsx';
import Field from '../components/Field.jsx';
import { LIMITS } from '../constants.js';
import { emptyProprietorDirector } from '../utils/formModel.js';

export default function Step2ProprietorsDirectors({ form, update, errors, disabled }) {
  return (
    <div>
      <div className="mb-3">
        <h5 className="mb-1">Step 2 — Proprietor / Directors Details</h5>
        <p className="text-muted small mb-0">
          Add all proprietors, partners, or directors responsible for the Customs Registration. At least one entry is required.
        </p>
      </div>

      <DynamicList
        title="Proprietor / Director"
        items={form.proprietorsDirectors}
        onChange={(rows) => update('proprietorsDirectors', rows)}
        createItem={emptyProprietorDirector}
        min={LIMITS.MIN_PROPRIETORS}
        error={errors.proprietorsDirectors}
        disabled={disabled}
        addLabel="Add Proprietor / Director"
      >
        {(row, index, setField) => (
          <>
            <Field
              id={`cur_pd_${index}_fullName`}
              label="Full Name"
              required
              value={row.fullName}
              onChange={(v) => setField('fullName', v)}
              error={errors[`proprietorsDirectors.${index}.fullName`]}
              disabled={disabled}
              placeholder="Full legal name"
            />
            <Field
              id={`cur_pd_${index}_nicPassport`}
              label="NIC / Passport Number"
              required
              value={row.nicPassport}
              onChange={(v) => setField('nicPassport', v)}
              error={errors[`proprietorsDirectors.${index}.nicPassport`]}
              disabled={disabled}
              placeholder="123456789V / 199512345678 / N1234567"
              help="Old NIC (9 digits + V/X), New NIC (12 digits), or Passport (6-15 alphanumeric chars)."
            />
            <Field
              id={`cur_pd_${index}_designation`}
              label="Designation"
              required
              value={row.designation}
              onChange={(v) => setField('designation', v)}
              error={errors[`proprietorsDirectors.${index}.designation`]}
              disabled={disabled}
              placeholder="e.g., Managing Director, Proprietor, Partner"
            />
            <Field
              id={`cur_pd_${index}_contactNumber`}
              label="Contact Number"
              type="tel"
              required
              value={row.contactNumber}
              onChange={(v) => setField('contactNumber', v)}
              error={errors[`proprietorsDirectors.${index}.contactNumber`]}
              disabled={disabled}
              placeholder="0771234567 or +94771234567"
            />
            <Field
              id={`cur_pd_${index}_residentialAddress`}
              label="Residential Address"
              type="textarea"
              rows={2}
              required
              col="col-12"
              value={row.residentialAddress}
              onChange={(v) => setField('residentialAddress', v)}
              error={errors[`proprietorsDirectors.${index}.residentialAddress`]}
              disabled={disabled}
              placeholder="Current residential address (5-250 characters)"
            />
          </>
        )}
      </DynamicList>
    </div>
  );
}
