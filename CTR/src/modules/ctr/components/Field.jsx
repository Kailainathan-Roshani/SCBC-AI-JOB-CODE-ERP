import React from 'react';

export default function Field({
  label,
  required = false,
  error = null,
  hint = null,
  children,
  className = '',
  htmlFor,
}) {
  return (
    <div className={className}>
      {label ? (
        <label className="ctr-label d-block" htmlFor={htmlFor}>
          {label}
          {required ? <span className="text-warning ms-1">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <div className="small mt-1" style={{ color: '#fda4af' }} role="alert">
          <i className="bi bi-exclamation-triangle me-1" />
          {error}
        </div>
      ) : hint ? (
        <div className="small mt-1" style={{ color: '#8fa4c2' }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}
