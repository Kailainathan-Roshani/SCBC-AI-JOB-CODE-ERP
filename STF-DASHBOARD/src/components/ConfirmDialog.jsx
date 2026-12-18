import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="glass modal-card" style={{ width: 'min(480px, 100%)' }}>
        <div className="row" style={{ marginBottom: '.7rem' }}>
          <div className="card-icon" style={{ marginBottom: 0, width: 38, height: 38 }}>
            <AlertTriangle size={18} />
          </div>
          <h3 style={{ margin: 0 }}>{title}</h3>
        </div>
        <p style={{ marginBottom: '1.25rem' }}>{message}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-gold'}`}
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
