import React from 'react';

export default function ConfirmModal({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger', // 'danger' | 'gold' | 'green'
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const btnCls =
    confirmVariant === 'gold'
      ? 'btn-gold'
      : confirmVariant === 'green'
      ? 'btn-green'
      : 'btn-danger-itfa';

  return (
    <div className="itfa-modal-backdrop" role="dialog" aria-modal="true">
      <div className="itfa-modal">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
          <h3 className="mb-0">{title}</h3>
          <button
            type="button"
            className="btn-itfa btn-sm-itfa"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <p className="mb-4">{message}</p>
        <div className="d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn-itfa"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn-itfa ${btnCls}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm" /> Processing...
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
