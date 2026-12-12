import React from 'react';
import { FiAlertCircle, FiCheckCircle, FiX } from 'react-icons/fi';
import { useEar } from '../../hooks/useEarReport';

export const Flash: React.FC = () => {
  const { flash, clearFlash } = useEar();

  if (!flash) return null;

  const isError = flash.type === 'err';

  return (
    <div className="flash-wrap" role="status" aria-live="polite">
      <div className={`flash ${isError ? 'error' : 'success'}`}>
        <div className="row">
          {isError ? <FiAlertCircle aria-hidden="true" /> : <FiCheckCircle aria-hidden="true" />}
          <span>{flash.message}</span>
        </div>
        <button
          type="button"
          onClick={clearFlash}
          aria-label="Dismiss notification"
        >
          <FiX />
        </button>
      </div>
    </div>
  );
};
