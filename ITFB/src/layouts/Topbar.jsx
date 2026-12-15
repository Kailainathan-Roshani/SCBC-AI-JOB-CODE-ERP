import { Link } from 'react-router-dom';
import { FilePlus2, Menu } from 'lucide-react';

export default function Topbar({ title, subtitle, onMenuOpen }) {
  return (
    <header className="scbc-topbar">

      <div className="d-flex align-items-center gap-3 min-w-0">

        <button
          type="button"
          className="btn btn-sm btn-scbc-outline d-lg-none"
          onClick={onMenuOpen}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <h5 className="mb-0 fw-semibold text-truncate">
            {title}
          </h5>

          {subtitle && (
            <div className="small text-muted text-truncate">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-shrink-0">

        <Link
          to="/applications/new"
          className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
        >
          <FilePlus2 size={15} />
          <span className="d-none d-sm-inline">
            New Application
          </span>
        </Link>

      </div>
    </header>
  );
}
