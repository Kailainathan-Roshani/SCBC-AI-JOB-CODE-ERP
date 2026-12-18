import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (!toasts.length) return null;

  return (
    <div className="scbc-toast-stack scbc-no-print" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        const isSuccess = toast.variant === 'success';
        const isWarning = toast.variant === 'warning';

        const borderColor = isError
          ? '#EF4444'
          : isSuccess
          ? '#10B981'
          : isWarning
          ? '#EAB308'
          : '#22D3EE';

        const Icon = isError
          ? AlertCircle
          : isSuccess
          ? CheckCircle2
          : isWarning
          ? AlertCircle
          : Info;

        return (
          <div
            key={toast.id}
            className="scbc-toast-card d-flex align-items-start gap-2"
            style={{ borderLeft: `4px solid ${borderColor}` }}
          >
            <Icon size={18} style={{ color: borderColor }} className="flex-shrink-0 mt-1" />
            <div className="flex-grow-1 min-w-0">
              {toast.title && (
                <div className="fw-semibold small text-white">{toast.title}</div>
              )}
              <div className="small text-secondary">{toast.message}</div>
            </div>
            <button
              type="button"
              className="btn btn-sm p-0 text-secondary border-0 bg-transparent"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
