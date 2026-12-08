import React from 'react';

export default function LoadingSpinner({ text = 'Loading ITFA records...' }) {
  return (
    <div className="glass d-flex align-items-center justify-content-center gap-3 py-4">
      <div className="spinner-border text-warning spinner-border-sm" role="status" />
      <span className="muted">{text}</span>
    </div>
  );
}
