import { cloneElement, isValidElement, useEffect, useRef, useState } from 'react';
import { UploadCloud, FileText } from 'lucide-react';
import { formatFileSize } from '../../utils/formatters';

export function FormField({ label, required = false, error, hint, full = false, children }) {
  const [dismissed, setDismissed] = useState(false);
  const fieldRef = useRef(null);
  useEffect(() => setDismissed(false), [error]);
  useEffect(() => {
    const form = fieldRef.current?.closest('form');
    if (!form) return undefined;
    const resetErrorVisibility = () => setDismissed(false);
    form.addEventListener('submit', resetErrorVisibility);
    return () => form.removeEventListener('submit', resetErrorVisibility);
  }, []);
  const visibleError = error && !dismissed ? error : '';
  const fieldControl = isValidElement(children)
    ? cloneElement(children, {
        'aria-invalid': Boolean(visibleError),
        onChange: (...args) => {
          setDismissed(true);
          children.props.onChange?.(...args);
        },
      })
    : children;

  return (
    <div
      ref={fieldRef}
      className={`field ${visibleError ? 'has-error' : ''}`}
      style={full ? { gridColumn: '1 / -1' } : undefined}
    >
      {label && (
        <label>
          {label} {required && <span style={{ color: 'var(--gold)' }}>*</span>}
        </label>
      )}
      {fieldControl}
      {visibleError && <p className="err" role="alert">{visibleError}</p>}
      {!visibleError && hint && <small>{hint}</small>}
    </div>
  );
}

export function InputField({
  label,
  required,
  error,
  hint,
  full,
  type = 'text',
  value,
  onChange,
  placeholder,
  disabled,
  min,
  max,
  step,
  name,
}) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} full={full}>
      <input
        name={name}
        type={type}
        className={`input ${error ? 'is-invalid' : ''}`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
      />
    </FormField>
  );
}

export function SelectField({
  label,
  required,
  error,
  hint,
  full,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled,
}) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} full={full}>
      <select
        className={`input ${error ? 'is-invalid' : ''}`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </FormField>
  );
}

export function TextareaField({
  label,
  required,
  error,
  hint,
  full = true,
  value,
  onChange,
  placeholder,
  disabled,
  rows = 3,
}) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} full={full}>
      <textarea
        rows={rows}
        className={`input ${error ? 'is-invalid' : ''}`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
      />
    </FormField>
  );
}

export function FileUploadField({
  label = 'Select Document',
  required,
  error,
  hint = 'Allowed: PDF, JPG, PNG (Max 10 MB)',
  accept = '.pdf,.jpg,.jpeg,.png',
  file,
  onFileSelect,
  progress = 0,
  uploading = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files[0]) {
      onFileSelect(files[0]);
    }
  };

  return (
    <FormField label={label} required={required} error={error} hint={hint} full>
      <div
        className={`ctfg-dropzone ${dragging ? 'dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)}
        />
        {file ? (
          <>
            <FileText size={26} color="#10B981" />
            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{file.name}</div>
            <small>{formatFileSize(file.size)} — Click to change file</small>
          </>
        ) : (
          <>
            <UploadCloud size={28} color="#22D3EE" />
            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              Click to browse or drag & drop file here
            </div>
            <small>Uploaded securely to Firebase Storage</small>
          </>
        )}

        {uploading && (
          <div style={{ width: '100%', maxWidth: 320, marginTop: 6 }}>
            <div className="progress">
              <div style={{ width: `${progress}%` }} />
            </div>
            <small style={{ color: 'var(--cyan)' }}>Uploading... {progress}%</small>
          </div>
        )}
      </div>
    </FormField>
  );
}

