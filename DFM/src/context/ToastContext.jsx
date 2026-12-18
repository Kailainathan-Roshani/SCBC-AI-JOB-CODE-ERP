import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext({
  toasts: [],
  showToast: () => {},
  showSuccess: () => {},
  showError: () => {},
  showWarning: () => {},
  showInfo: () => {},
  dismissToast: () => {},
});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seqRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, variant = 'info', duration = 5000 }) => {
      seqRef.current += 1;
      const id = `toast-${seqRef.current}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      if (duration > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      showToast,
      showSuccess: (message, title = 'Success') =>
        showToast({ title, message, variant: 'success', duration: 4500 }),
      showError: (message, title = 'Error') =>
        showToast({ title, message, variant: 'error', duration: 7000 }),
      showWarning: (message, title = 'Attention') =>
        showToast({ title, message, variant: 'warning', duration: 6000 }),
      showInfo: (message, title = 'Notice') =>
        showToast({ title, message, variant: 'info', duration: 4500 }),
      dismissToast,
    }),
    [toasts, showToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  return useContext(ToastContext);
}
