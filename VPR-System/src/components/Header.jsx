import { Link } from 'react-router-dom';
import { FiMenu, FiX } from 'react-icons/fi';
import { isFirebaseConfigured } from '../firebase';

export default function Header({ menuOpen, onToggleMenu }) {
  const online = isFirebaseConfigured();

  return (
    <header className="topbar no-print">
      <div className="topbar-inner">
        <Link to="/review" className="brand">
          <span className="brand-mark">VPR</span>
          <span className="brand-title">Visa Purpose Report Portal</span>
        </Link>

        <div className="topbar-actions">
          <div className="top-status" title="Firebase Firestore & Storage status">
           
          </div>
          <Link to="/review" className="topnav-link">
            Dashboard
          </Link>
          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle sections menu"
            aria-expanded={menuOpen}
            onClick={onToggleMenu}
          >
            {menuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}