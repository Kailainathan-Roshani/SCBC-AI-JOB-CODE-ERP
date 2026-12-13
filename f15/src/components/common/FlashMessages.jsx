import React from 'react';
import { useForm15 } from '../../context/Form15Context';

export default function FlashMessages() {
  const { flashes, dismissFlash } = useForm15();

  if (!flashes.length) return null;

  return (
    <div className="flash-wrap" role="status" aria-live="polite">
      {flashes.map((item) => (
        <div key={item.id} className={`flash ${item.type || 'info'}`}>
          <span>{item.message}</span>
          <button
            type="button"
            onClick={() => dismissFlash(item.id)}
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
