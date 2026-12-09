import { useEffect } from 'react';

export default function Toast({ toast, onClear }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => onClear?.(), 3600);
    return () => clearTimeout(t);
  }, [toast, onClear]);

  if (!toast) return null;

  const borderColor =
    toast.type === 'error'
      ? 'rgba(248, 113, 113, 0.55)'
      : toast.type === 'success'
      ? 'rgba(16, 185, 129, 0.55)'
      : 'rgba(234, 179, 8, 0.55)';

  return (
    <div className="itfp-toast" style={{ borderColor }} role="status">
      {toast.message}
    </div>
  );
}
