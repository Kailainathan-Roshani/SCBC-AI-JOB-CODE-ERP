import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import { resolveModulePath } from '../constants/navigation';

export default function Header({
  title = 'ITFD Dashboard',
  subtitle = 'All Company Directors — Application & RAMIS Management',
  basePath = '',
  onToggleSidebar,
}) {


  return (
    <header className="itfd-header">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-sm btn-itfd-ghost d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <h2 className="itfd-header-title text-truncate">{title}</h2>
          <p className="itfd-header-subtitle text-truncate">{subtitle}</p>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
        

        

        

        <Link
          to={resolveModulePath(basePath, 'applications/new')}
          className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
        >
          <Plus size={15} />
          <span>New Application</span>
        </Link>
      </div>
    </header>
  );
}
