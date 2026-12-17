import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { resolveModulePath } from '../constants/navigation';

export default function NotFoundPage({ basePath = '' }) {
  return (
    <div className="itfd-card p-5 text-center">
      <h2 className="h4 fw-bold text-warning mb-2">Page Not Found</h2>
      <p className="small itfd-text-secondary mb-3">
        The requested ITFD route does not exist.
      </p>
      <Link
        to={resolveModulePath(basePath, '')}
        className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
      >
        <ArrowLeft size={14} />
        <span>Return to ITFD Dashboard</span>
      </Link>
    </div>
  );
}
