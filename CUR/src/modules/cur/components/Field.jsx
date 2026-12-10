export default function Field({
  label,
  value,
  onChange,
  onBlur,
  error,
  type = 'text',
  options = [],
  datalistId,
  datalistOptions = [],
  required = false,
  placeholder = '',
  disabled = false,
  help = '',
  rows = 3,
  id,
  col = 'col-md-6',
  min = 0,
  step = '0.01',
}) {
  const fieldId =
    id || `cur_f_${label.replace(/[^A-Za-z0-9]+/g, '_')}_${Math.abs(String(placeholder).length)}`;
  const invalidClass = error ? ' is-invalid' : '';

  let control;
  if (type === 'textarea') {
    control = (
      <textarea
        id={fieldId}
        className={`form-control${invalidClass}`}
        rows={rows}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        disabled={disabled}
        placeholder={placeholder}
      />
    );
  } else if (type === 'select') {
    control = (
      <select
        id={fieldId}
        className={`form-select${invalidClass}`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        disabled={disabled}
      >
        <option value="">{placeholder || `Select ${label}`}</option>
        {options.map((opt) => {
          const val = typeof opt === 'object' && opt !== null ? opt.value : opt;
          const text = typeof opt === 'object' && opt !== null ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {text}
            </option>
          );
        })}
      </select>
    );
  } else {
    control = (
      <>
        <input
          id={fieldId}
          type={type}
          list={datalistId || undefined}
          className={`form-control${invalidClass}`}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          placeholder={placeholder}
          {...(type === 'number' ? { min, step } : {})}
        />
        {datalistId && datalistOptions.length > 0 && (
          <datalist id={datalistId}>
            {datalistOptions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        )}
      </>
    );
  }

  return (
    <div className={col}>
      <label htmlFor={fieldId} className="form-label">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {control}
      {help && !error && <div className="form-text">{help}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
