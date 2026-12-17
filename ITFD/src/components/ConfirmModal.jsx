import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'gold',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  if (!open) return null;

  const btnClass =
    variant === 'danger'
      ? 'btn-itfd-danger'
      : variant === 'emerald'
      ? 'btn-itfd-emerald'
      : 'btn-itfd-gold';

  return (
    <div
      className="itfd-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="itfd-confirm-title"
    >
      <div className="itfd-modal">
        <div className="itfd-card-header">
          <h3 id="itfd-confirm-title" className="itfd-card-title">
            {variant === 'danger' ? (
              <AlertTriangle size={18} className="text-danger" />
            ) : (
              <CheckCircle2 size={18} className="text-warning" />
            )}
            <span>{title}</span>
          </h3>
          <button
            type="button"
            className="btn btn-sm btn-itfd-ghost p-1"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-3">
          {message && <p className="small mb-2 text-light">{message}</p>}
          {children}
        </div>

        <div
          className="px-3 py-2 d-flex justify-content-end gap-2"
          style={{ borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}
        >
          <button
            type="button"
            className="btn btn-sm btn-itfd-ghost"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${btnClass}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
