import { AlertCircle, Info } from 'lucide-react';
import { FORM_OPTIONS } from '../../config/formSchema';

export function SectionHeader({ number, title, subtitle, showSchemaNotice = false }) {
  return (
    <>
      <div className="ctfn-section-header">
        <div>
          <span className="ctfn-section-badge">SECTION {number}</span>
          <h2 className="ctfn-section-title">{title}</h2>
          {subtitle && <p className="ctfn-section-subtitle">{subtitle}</p>}
        </div>
      </div>

      {showSchemaNotice && (
        <div className="ctfn-schema-note">
          <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{FORM_OPTIONS.schemaNotice}</span>
        </div>
      )}
    </>
  );
}

export function FieldError({ message }) {
  if (!message) return null;
  return (
    <span className="ctfn-error-text" role="alert">
      <AlertCircle size={13} />
      <span>{message}</span>
    </span>
  );
}

export function FormInputField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  required = true,
  hint = '',
  error = '',
  fullWidth = false,
  max,
  min,
}) {
  return (
    <div className={`ctfn-field ${fullWidth ? 'ctfn-field--full' : ''}`}>
      <label className="ctfn-label" htmlFor={id}>
        <span>
          {label}
          {required && <span className="ctfn-required-dot">*</span>}
        </span>
        {hint && <span className="ctfn-label-hint">{hint}</span>}
      </label>
      <input
        id={id}
        type={type}
        className={`ctfn-input ${error ? 'has-error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        max={max}
        min={min}
      />
      <FieldError message={error} />
    </div>
  );
}

export function FormSelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  required = true,
  error = '',
  fullWidth = false,
}) {
  return (
    <div className={`ctfn-field ${fullWidth ? 'ctfn-field--full' : ''}`}>
      <label className="ctfn-label" htmlFor={id}>
        <span>
          {label}
          {required && <span className="ctfn-required-dot">*</span>}
        </span>
      </label>
      <select
        id={id}
        className={`ctfn-select ${error ? 'has-error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}

export function FormTextareaField({
  id,
  label,
  value,
  onChange,
  placeholder = '',
  required = true,
  hint = '',
  error = '',
  fullWidth = false,
}) {
  return (
    <div className={`ctfn-field ${fullWidth ? 'ctfn-field--full' : ''}`}>
      <label className="ctfn-label" htmlFor={id}>
        <span>
          {label}
          {required && <span className="ctfn-required-dot">*</span>}
        </span>
        {hint && <span className="ctfn-label-hint">{hint}</span>}
      </label>
      <textarea
        id={id}
        className={`ctfn-textarea ${error ? 'has-error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <FieldError message={error} />
    </div>
  );
}
