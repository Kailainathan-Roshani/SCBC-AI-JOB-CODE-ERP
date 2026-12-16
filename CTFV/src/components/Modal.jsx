import React, { useEffect } from 'react';

export default function Modal({ open, title, subtitle, onClose, size = '', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`glass modal-card ${size}`}>
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 style={{ margin: 0 }}>{title}</h2>
            {subtitle && <small className="muted">{subtitle}</small>}
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕ Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
