import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import './ToastNotification.css';

export function ToastNotification({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="flash-wrap" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`flash ${toast.type || 'info'}`}>
          <div style={{ display: 'flex', gap: '.65rem', alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
            <div style={{ marginTop: 2, flexShrink: 0 }}>
              {toast.type === 'success' ? (
                <CheckCircle2 size={18} color="#10B981" />
              ) : toast.type === 'error' ? (
                <AlertCircle size={18} color="#F87171" />
              ) : (
                <Info size={18} color="#22D3EE" />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              {toast.title && (
                <div style={{ fontSize: '.9rem', fontWeight: 700, color: 'var(--text)' }}>
                  {toast.title}
                </div>
              )}
              <div style={{ fontSize: '.83rem', color: 'var(--muted)' }}>{toast.message}</div>
            </div>
          </div>
          <button
            type="button"
            className="flash-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
