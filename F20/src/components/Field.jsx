export default function Field({
  label, value, onChange, error, type = 'text', options = [], required,
  placeholder, disabled, help, rows = 3, id, col = 'col-md-6',
}) {
  const cls = `form-control${error ? ' is-invalid' : ''}`;
  const fieldId = id || `f20_${label.replace(/\W+/g, '_')}_${Math.abs(String(placeholder || '').length)}`;
  let control;

  if (type === 'textarea') {
    control = (
      <textarea
        id={fieldId}
        className={cls}
        rows={rows}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
      />
    );
  } else if (type === 'select') {
    control = (
      <select
        id={fieldId}
        className={`form-select${error ? ' is-invalid' : ''}`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const val = typeof o === 'object' && o !== null ? o.value : o;
          const text = typeof o === 'object' && o !== null ? o.label : o;
          return <option key={val} value={val}>{text}</option>;
        })}
      </select>
    );
  } else {
    control = (
      <input
        id={fieldId}
        type={type}
        className={cls}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div className={col}>
      <label htmlFor={fieldId} className="form-label">
        {label}{required && <span className="text-danger"> *</span>}
      </label>
      {control}
      {help && !error && <div className="form-text">{help}</div>}
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
