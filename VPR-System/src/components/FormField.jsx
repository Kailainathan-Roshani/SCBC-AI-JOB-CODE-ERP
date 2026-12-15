export default function FormField({
  label,
  error,
  span2 = false,
  required = false,
  hint = '',
  children,
}) {
  return (
    <div className={`field${span2 ? ' span-2' : ''}${error ? ' has-error' : ''}`}>
      <label>
        {label}
        {required ? ' *' : ''}
      </label>
      {children}
      {hint && !error && <small className="muted">{hint}</small>}
      {error && <p className="err">{error}</p>}
    </div>
  );
}
