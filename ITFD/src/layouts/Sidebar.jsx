import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  FilePlus2,
  Files,
  FolderKanban,
  History,
  LayoutDashboard,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ITFD_NAV_ITEMS, resolveModulePath } from '../constants/navigation';

const NAV_ICON_MAP = {
  dashboard: LayoutDashboard,
  'new-application': FilePlus2,
  applications: FolderKanban,
  review: ShieldCheck,
  corrections: AlertTriangle,
  ramis: Send,
  completed: CheckCircle2,
  documents: Files,
  activity: History,
  reports: BarChart3,
};

export default function Sidebar({ basePath = '', open = false, onClose }) {


  return (
    <>
      <div
        className={`itfd-sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`itfd-sidebar ${open ? 'open' : ''}`} aria-label="ITFD Navigation">
        <div className="itfd-sidebar-brand">
          <div className="d-flex align-items-center justify-content-between">
            <span className="itfd-brand-badge">
              <Building2 size={13} />
              SCBC ITFD
            </span>
            <button
              type="button"
              className="btn btn-sm btn-itfd-ghost d-lg-none p-1"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          </div>
          <h1 className="itfd-brand-title">ITFD Dashboard</h1>
          <p className="itfd-brand-subtitle">All Company Directors</p>
        </div>

        <ul className="itfd-nav-list">
          {ITFD_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICON_MAP[item.key] || LayoutDashboard;
            const target = resolveModulePath(basePath, item.path);
            return (
              <li key={item.key}>
                <NavLink
                  to={target}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `itfd-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  <Icon size={17} strokeWidth={2.1} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>

        </aside>
    </>
  );
}
