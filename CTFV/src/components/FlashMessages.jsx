import React from 'react';
import { useApp } from '../context/AppContext';

export default function FlashMessages() {
  const { flashes, dismissFlash } = useApp();
  if (!flashes.length) return null;

  return (
    <div className="flash-wrap" aria-live="polite">
      {flashes.map((f) => (
        <div key={f.id} className={`flash ${f.type || 'info'}`}>
          <span>{f.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissFlash(f.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
