import { Plus, Trash2, UserCheck } from 'lucide-react';
import { FieldError, FormInputField, FormTextareaField, SectionHeader } from '../shared/FormControls';
import '../../styles/buttons.css';
import '../../styles/formSections.css';

export function DirectorDetails({
  directors,
  errors,
  onUpdateDirector,
  onAddDirector,
  onRemoveDirector,
}) {
  return (
    <div>
      <SectionHeader
        number="04"
        title="Director Details"
        subtitle="Record all active directors of the company. You may add, edit, or remove directors as required."
      />

      {errors._general && (
        <div style={{ marginBottom: '1rem' }}>
          <FieldError message={errors._general} />
        </div>
      )}

      <div className="stack">
        {directors.map((director, idx) => (
          <div key={director.id} className="subcard">
            <div className="subcard-header">
              <div className="subcard-title">
                <UserCheck size={18} color="#22D3EE" />
                <span>
                  Director #{idx + 1}
                  {director.fullName ? ` — ${director.fullName}` : ''}
                </span>
              </div>

              {directors.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onRemoveDirector(director.id)}
                  aria-label={`Remove Director ${idx + 1}`}
                >
                  <Trash2 size={14} />
                  <span>Remove Director</span>
                </button>
              )}
            </div>

            <div className="form-grid">
              <FormInputField
                id={`director-${idx}-name`}
                label="Director Full Name"
                value={director.fullName}
                onChange={(val) => onUpdateDirector(director.id, 'fullName', val)}
                placeholder="Full legal name"
                error={errors[`${idx}.fullName`]}
              />

              <FormInputField
                id={`director-${idx}-id`}
                label="Director Identification Number"
                value={director.identificationNumber}
                onChange={(val) => onUpdateDirector(director.id, 'identificationNumber', val)}
                placeholder="National ID / Passport / DIN"
                error={errors[`${idx}.identificationNumber`]}
              />

              <FormTextareaField
                id={`director-${idx}-address`}
                label="Residential Address"
                value={director.residentialAddress}
                onChange={(val) => onUpdateDirector(director.id, 'residentialAddress', val)}
                placeholder="Full residential address"
                error={errors[`${idx}.residentialAddress`]}
                fullWidth
              />

              <FormInputField
                id={`director-${idx}-email`}
                label="Email Address"
                type="email"
                value={director.email}
                onChange={(val) => onUpdateDirector(director.id, 'email', val)}
                placeholder="director@company.com"
                error={errors[`${idx}.email`]}
              />

              <FormInputField
                id={`director-${idx}-contact`}
                label="Contact Number"
                type="tel"
                value={director.contactNumber}
                onChange={(val) => onUpdateDirector(director.id, 'contactNumber', val)}
                placeholder="+1 555 987 6543"
                error={errors[`${idx}.contactNumber`]}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '1.15rem' }}>
        <button type="button" className="btn" onClick={onAddDirector}>
          <Plus size={16} />
          <span>Add Another Director</span>
        </button>
      </div>
    </div>
  );
}
