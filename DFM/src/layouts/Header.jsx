import { Link } from 'react-router-dom';
import { FilePlus2, Menu, ShieldCheck, UserCheck } from 'lucide-react';
import { DFM_BASE_PATH, ROLES } from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Header({ title, subtitle, onMenuOpen }) {
  const { role, isDevPreview, setDevPreviewRole } = useAuth();
  const isAdmin = role === ROLES.ADMIN;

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
          <h5 className="mb-0 fw-semibold text-truncate text-white">{title}</h5>
          {subtitle && (
            <div className="small text-secondary text-truncate">{subtitle}</div>
          )}
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-shrink-0">
        {isDevPreview ? (
          <div
            className="d-none d-sm-inline-flex align-items-center gap-1"
            role="group"
            aria-label="Test Session Role"
          >
            <button
              type="button"
              className={`btn btn-sm ${
                !isAdmin ? 'btn-scbc-gold' : 'btn-scbc-outline'
              }`}
              onClick={() => setDevPreviewRole(ROLES.STAFF)}
              title="Preview Staff role"
            >
              Staff View
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                isAdmin ? 'btn-scbc-cyan' : 'btn-scbc-outline'
              }`}
              onClick={() => setDevPreviewRole(ROLES.ADMIN)}
              title="Preview Admin role"
            >
              Admin View
            </button>
          </div>
        ) : (
          role && (
            <span className={`scbc-role-chip ${isAdmin ? 'is-admin' : 'is-staff'}`}>
              {isAdmin ? <ShieldCheck size={14} /> : <UserCheck size={14} />}
              <span>{isAdmin ? 'Admin' : 'Staff'}</span>
            </span>
          )
        )}

        {role === ROLES.STAFF && (
          <Link
            to={`${DFM_BASE_PATH}/new`}
            className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
          >
            <FilePlus2 size={15} />
            <span className="d-none d-sm-inline">New DFM Record</span>
          </Link>
        )}
      </div>
    </header>
  );
}
