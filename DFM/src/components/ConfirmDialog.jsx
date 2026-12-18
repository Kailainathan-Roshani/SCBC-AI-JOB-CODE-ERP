import { X } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  busy = false,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  const confirmClass =
    confirmVariant === 'danger'
      ? 'btn-danger'
      : confirmVariant === 'emerald'
      ? 'btn-scbc-emerald'
      : 'btn-scbc-gold';

  return (
    <div
      className="scbc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dfm-confirm-title"
    >
      <div className="modal-content" style={{ maxWidth: 460, width: '100%' }}>
        <div className="modal-header d-flex align-items-center justify-content-between">
          <h6 id="dfm-confirm-title" className="modal-title fw-semibold mb-0">
            {title}
          </h6>
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body text-secondary">{message}</div>

        <div className="modal-footer d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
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
  );
}
