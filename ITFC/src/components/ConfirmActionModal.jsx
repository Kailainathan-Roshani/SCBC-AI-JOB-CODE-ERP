import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmActionModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'gold', // 'gold' | 'danger' | 'emerald'
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmClass =
    confirmVariant === 'danger'
      ? 'btn-danger'
      : confirmVariant === 'emerald'
        ? 'btn-scbc-emerald'
        : 'btn-scbc-gold';

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.72)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content scbc-panel border-secondary">
          <div className="modal-header border-secondary">
            <div className="d-flex align-items-center gap-2">
              <AlertTriangle
                size={18}
                className={
                  confirmVariant === 'danger'
                    ? 'text-danger'
                    : 'text-scbc-gold'
                }
              />
              <h5 className="modal-title h6 fw-bold mb-0">{title}</h5>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline"
              onClick={onCancel}
              disabled={busy}
              aria-label="Close"
            >
              <X size={15} />
            </button>
          </div>
          <div className="modal-body">
            <p className="mb-0 small text-light">{message}</p>
          </div>
          <div className="modal-footer border-secondary">
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline"
              onClick={onCancel}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-sm ${confirmClass}`}
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
