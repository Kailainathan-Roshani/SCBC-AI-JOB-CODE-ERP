export default function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  options = [],
  placeholder = '',
  required = false,
  readOnly = false,
  disabled = false,
  error = '',
  hint = '',
  min,
  max,
  step,
  className = '',
  rightAddon = null,
}) {
  const inputId = `field-${name}`;
  const invalidClass = error ? 'is-invalid' : '';

  return (
    <div className={`field-group ${className}`}>
      <label htmlFor={inputId} className="field-label">
        <span>
          {label}
          {required && <span className="required-star">*</span>}
        </span>
        {hint && <span className="field-hint">{hint}</span>}
      </label>

      {type === 'select' ? (
        <select
          id={inputId}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          disabled={disabled}
          className={`select-control ${invalidClass}`}
        >
          <option value="">{placeholder || `Select ${label}`}</option>
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={inputId}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={disabled}
          className={`textarea-control ${invalidClass}`}
        />
      ) : (
        <div className="input-with-addon">
          <input
            id={inputId}
            name={name}
            type={type}
            value={value ?? ''}
            onChange={onChange}
            placeholder={placeholder}
            readOnly={readOnly}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
            className={`input-control ${invalidClass}`}
            style={rightAddon ? { paddingRight: '38px' } : undefined}
          />
          {rightAddon}
        </div>
      )}

      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
