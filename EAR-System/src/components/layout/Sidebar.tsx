import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  FiClock,
  FiFilePlus,
  FiFileText,
  FiHome,
  
} from 'react-icons/fi';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const statusParam = new URLSearchParams(location.search).get('status');
  const isPendingActive = location.pathname === '/ear' && statusParam === 'Submitted';
  const isAllReportsActive = location.pathname === '/ear' && statusParam !== 'Submitted';

  return (
    <aside
      className={`sidebar${isOpen ? ' open' : ''}`}
      aria-label="Primary Navigation"
    >
      <div className="side-title">EAR – External Audit Report</div>

      <nav aria-label="Main Menu">
        <NavLink to="/" end onClick={onClose}>
          <span>
            <FiHome aria-hidden="true" />
            <span>Dashboard</span>
          </span>
        </NavLink>

        <NavLink
          to="/ear"
          end
          className={() => (isAllReportsActive ? 'active' : '')}
          onClick={onClose}
        >
          <span>
            <FiFileText aria-hidden="true" />
            <span>All Reports</span>
          </span>
        </NavLink>

        <NavLink to="/ear/new" onClick={onClose}>
          <span>
            <FiFilePlus aria-hidden="true" />
            <span>New EAR</span>
          </span>
        </NavLink>

        <NavLink
          to="/ear?status=Submitted"
          className={() => (isPendingActive ? 'active' : '')}
          onClick={onClose}
        >
          <span>
            <FiClock aria-hidden="true" />
            <span>Pending Review</span>
          </span>
        </NavLink>
      </nav>

      
    </aside>
  );
};
