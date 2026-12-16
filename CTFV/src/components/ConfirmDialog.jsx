import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function ConfirmDialog() {
  const { confirmState, closeConfirm, notify } = useApp();
  const [busy, setBusy] = useState(false);

  if (!confirmState) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await confirmState.onConfirm?.();
      closeConfirm();
    } catch (err) {
      notify(err?.message || 'Action failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true">
      <div className="glass modal-card narrow">
        <h3 style={{ color: 'var(--bad)' }}>{confirmState.title || 'Confirm Deletion'}</h3>
        <p>{confirmState.message || 'Are you sure you want to delete this record? This action cannot be undone.'}</p>
        <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1.2rem' }}>
          <button type="button" className="btn btn-sm" onClick={closeConfirm} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? <span className="spinner" /> : null}
            {busy ? 'Processing...' : confirmState.confirmLabel || 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
