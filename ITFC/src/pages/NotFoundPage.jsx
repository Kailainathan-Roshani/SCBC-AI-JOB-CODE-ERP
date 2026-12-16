import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="scbc-panel p-4 text-center">
      <h2 className="h4 fw-bold mb-2">Page Not Found</h2>
      <p className="small text-scbc-muted mb-3">
        The requested ITFC route does not exist.
      </p>
      <Link to="/" className="btn btn-sm btn-scbc-gold">
        Return to ITFC Dashboard
      </Link>
    </div>
  );
}
