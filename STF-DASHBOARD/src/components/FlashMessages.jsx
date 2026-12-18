import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function FlashMessages() {
  const { flashes, dismissFlash } = useApp();
  if (!flashes.length) return null;

  return (
    <div className="flash-wrap no-print" role="status" aria-live="polite">
      {flashes.map((item) => (
        <div key={item.id} className={`flash ${item.type}`}>
          <span>{item.message}</span>
          <button type="button" onClick={() => dismissFlash(item.id)} aria-label="Close notification">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
