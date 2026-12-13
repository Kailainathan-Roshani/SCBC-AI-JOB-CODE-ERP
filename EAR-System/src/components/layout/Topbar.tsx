import React from 'react';
import { Link } from 'react-router-dom';
import { FiMenu } from 'react-icons/fi';

interface TopbarProps {
  onToggleSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  return (
    <header className="topbar">
      <div className="container">
        <button
          type="button"
          className="menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <FiMenu />
        </button>

        <Link to="/" className="brand">
          <div className="brand-mark" aria-hidden="true">
            EAR
          </div>
          <div className="brand-text">
            <strong>External Audit Report Portal</strong>
          </div>
        </Link>

        <Link to="/" className="top-link">
          Dashboard
        </Link>
      </div>
    </header>
  );
};