import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiMenu, FiX } from 'react-icons/fi';
import { isFirebaseConfigured } from '../firebase';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const online = isFirebaseConfigured();
  const isFormRoute = pathname === '/' || pathname.startsWith('/form');

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="topbar no-print">
      <div className="container">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">VPR</span>
          <span className="brand-text">
            <strong>VPR System</strong>
            <small>Visa Purpose Report</small>
          </span>
        </Link>

        <nav className={`nav${menuOpen ? ' open' : ''}`} aria-label="Primary navigation">
          <NavLink
            to="/"
            onClick={closeMenu}
            className={() => (isFormRoute ? 'active' : undefined)}
          >
            VPR Form
          </NavLink>
          <NavLink
            to="/review"
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            Employee Review
          </NavLink>
        </nav>

        <div className="topbar-actions">
          <div className="top-status" title="Firebase Firestore & Storage status">
            <span className={`status-dot ${online ? 'online' : 'offline'}`} aria-hidden="true" />
            <span>{online ? 'online' : 'Env Required'}</span>
          </div>

          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
