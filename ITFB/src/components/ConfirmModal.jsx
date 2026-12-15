import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  busy = false,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.78)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div
          className="modal-content"
          style={{
            backgroundColor: '#111827',
            border: '1px solid rgba(148, 163, 184, 0.28)',
          }}
        >
          <div className="modal-header border-secondary border-opacity-25">
            <div className="d-flex align-items-center gap-2">
              <AlertTriangle size={18} className="text-warning" />
              <h5 className="modal-title fw-semibold mb-0">{title}</h5>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline"
              onClick={onCancel}
              disabled={busy}
            >
              <X size={16} />
            </button>
          </div>
          <div className="modal-body text-light">{message}</div>
          <div className="modal-footer border-secondary border-opacity-25">
            <button
              type="button"
              className="btn btn-scbc-outline"
              onClick={onCancel}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-${confirmVariant}`}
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
