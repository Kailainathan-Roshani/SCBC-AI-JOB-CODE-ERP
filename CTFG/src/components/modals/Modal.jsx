import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, feature, size = 'md', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : '';

  return createPortal(
    <div
      className="ctfg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`ctfg-modal ${sizeClass}`}>
        <div className="ctfg-modal-head">
          <div>
            <h2 className="ctfg-modal-feature">{(feature || title || 'Details').toUpperCase()}</h2>
            {title && title.toUpperCase() !== (feature || title).toUpperCase() && (
              <small className="ctfg-modal-context">{title}</small>
            )}
            {subtitle && <small>{subtitle}</small>}
          </div>
          <button
            type="button"
            className="ctfg-icon-action"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>
        <div className="ctfg-modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}

