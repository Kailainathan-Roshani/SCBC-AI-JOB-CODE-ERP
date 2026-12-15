import { X } from 'lucide-react';
import { useToast } from '../hooks/useToast.jsx';

const VARIANT_ACCENT = {
  success: '#10B981',
  danger: '#F87171',
  warning: '#EAB308',
  info: '#22D3EE',
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="scbc-toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="scbc-toast-card"
          style={{
            borderLeft: `4px solid ${VARIANT_ACCENT[toast.variant] || '#22D3EE'}`,
          }}
        >
          <div className="d-flex align-items-start justify-content-between gap-2">
            <div>
              {toast.title && (
                <div className="fw-semibold small mb-1">{toast.title}</div>
              )}
              <div className="small text-light opacity-90">{toast.message}</div>
            </div>
            <button
              type="button"
              className="btn btn-sm p-0 text-muted border-0 bg-transparent"
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
