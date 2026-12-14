import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const iconMap = {
  success: <CheckCircle2 size={17} color="#10B981" />,
  error: <AlertCircle size={17} color="#F87171" />,
  warning: <AlertCircle size={17} color="#EAB308" />,
  info: <Info size={17} color="#22D3EE" />,
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="flash-wrap" aria-live="polite">
      {toasts.map((toast) => {
        const flashClass =
          toast.type === 'error'
            ? 'error'
            : toast.type === 'warning' || toast.type === 'info'
              ? 'info'
              : 'success';
        return (
          <div key={toast.id} className={`flash ${flashClass}`}>
            <div className="row" style={{ gap: '0.6rem', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <div style={{ marginTop: 2 }}>{iconMap[toast.type] || iconMap.success}</div>
              <div>
                {toast.title && (
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text)' }}>
                    {toast.title}
                  </div>
                )}
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{toast.message}</div>
              </div>
            </div>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

