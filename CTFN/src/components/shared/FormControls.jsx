import { AlertCircle, Info } from 'lucide-react';
import { FORM_OPTIONS } from '../../config/formSchema';
import '../../styles/formSections.css';

export function SectionHeader({ number, title, subtitle, showSchemaNotice = false }) {
  return (
    <>
      <div className="section-head-bar">
        <span className="eyebrow">SECTION {number}</span>
        <h2 style={{ marginTop: '.2rem' }}>{title}</h2>
        {subtitle && <p style={{ marginBottom: 0 }}>{subtitle}</p>}
      </div>

      {showSchemaNotice && (
        <div className="notice">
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
    <span className="err" role="alert">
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
    <div className={`field ${fullWidth ? 'field-full' : ''} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        <span>
          {label}
          {required && <span className="required-dot">*</span>}
        </span>
        {hint && <small>{hint}</small>}
      </label>
      <input
        id={id}
        type={type}
        className={`input ${error ? 'has-error' : ''}`}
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
    <div className={`field ${fullWidth ? 'field-full' : ''} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        <span>
          {label}
          {required && <span className="required-dot">*</span>}
        </span>
      </label>
      <select
        id={id}
        className={`input ${error ? 'has-error' : ''}`}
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
    <div className={`field ${fullWidth ? 'field-full' : ''} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        <span>
          {label}
          {required && <span className="required-dot">*</span>}
        </span>
        {hint && <small>{hint}</small>}
      </label>
      <textarea
        id={id}
        className={`input ${error ? 'has-error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <FieldError message={error} />
    </div>
  );
}
