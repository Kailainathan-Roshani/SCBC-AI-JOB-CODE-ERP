import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export function ToastNotification({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="ctfn-toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`ctfn-toast ctfn-toast--${toast.type || 'info'}`}>
          <div style={{ marginTop: 2, flexShrink: 0 }}>
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} color="#34d399" />
            ) : toast.type === 'error' ? (
              <AlertCircle size={18} color="#fb7185" />
            ) : (
              <Info size={18} color="#22d3ee" />
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            {toast.title && (
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc', marginBottom: 2 }}>
                {toast.title}
              </div>
            )}
            <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.45 }}>
              {toast.message}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              padding: 2,
              display: 'flex',
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
