import { AlertTriangle, Building2, Cloud, Menu, ShieldCheck, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import './Header.css';

export function Header({
  referenceNumber,
  isSubmitted,
  firebaseConfigured,
  showFilingRef = false,
  portalTitle = 'CTFN System',
  mobileNavOpen = false,
  onToggleMobileNav,
}) {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <div className="topbar-left">
          {onToggleMobileNav && (
            <button
              type="button"
              className="menu-btn"
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              onClick={onToggleMobileNav}
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}

          <NavLink to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Building2 size={20} />
            </span>
            <span className="brand-text">
              <strong>{portalTitle}</strong>
              <small>No Operation Company Management System</small>
            </span>
          </NavLink>
        </div>

        <div className="header-meta">
          {showFilingRef && referenceNumber && (
            <span className="badge gold ctfn-mono">
              <ShieldCheck size={13} />
              <span>Ref: {referenceNumber}</span>
            </span>
          )}

          <span
            className={`badge ${
              isSubmitted ? 'ok' : firebaseConfigured ? 'cyan' : 'bad'
            }`}
            title={
              firebaseConfigured
                ? 'Connected to Cloud Firestore & Document Storage'
                : 'Firebase environment variables missing or invalid'
            }
          >
            {firebaseConfigured ? <Cloud size={13} /> : <AlertTriangle size={13} />}
            <span>
              {isSubmitted
                ? 'Submitted'
                : firebaseConfigured
                  ? 'Firestore Active'
                  : 'Config Missing'}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
