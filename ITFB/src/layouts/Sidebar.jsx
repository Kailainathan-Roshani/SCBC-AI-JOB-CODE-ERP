import { NavLink } from 'react-router-dom';
import {
  Activity,
  ClipboardCheck,
  FilePlus2,
  Files,
  LayoutDashboard,
  X,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose, metrics }) {
  const navItems = [
    {
      to: '/',
      label: 'Dashboard',
      icon: LayoutDashboard,
      end: true,
    },
    {
      to: '/applications',
      label: 'Applications',
      icon: Files,
      end: true,
      count: metrics?.total,
    },
    {
      to: '/applications/new',
      label: 'New Application',
      icon: FilePlus2,
      end: true,
    },
    {
      to: '/admin-review',
      label: 'Admin Review & RAMIS',
      icon: ClipboardCheck,
      count:
        (metrics?.pendingVerification || 0) +
        (metrics?.readyForRamis || 0) +
        (metrics?.submittedToRamis || 0),
    },
    {
      to: '/activity',
      label: 'Activity & Audit Log',
      icon: Activity,
    },
  ];

  return (
    <>
      <div
        className={`scbc-sidebar-backdrop ${isOpen ? 'show' : ''}`}
        onClick={onClose}
      />

      <aside className={`scbc-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="scbc-sidebar-header d-flex align-items-center justify-content-between">

          <div className="d-flex align-items-center gap-2">
            <span className="scbc-brand-mark">ITFB</span>

            <div>
              <div className="scbc-brand-title">ITFB System</div>
              <div className="scbc-brand-subtitle">
                SCBC Business Consultants
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-lg-none"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="scbc-sidebar-nav">
          <div className="scbc-nav-section-label">
            Main Menu
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `scbc-nav-link ${isActive ? 'active' : ''}`
                }
              >
                <span className="d-flex align-items-center gap-2">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>

                {typeof item.count === 'number' && (
                  <span className="scbc-nav-count">
                    {item.count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="scbc-sidebar-footer">
          <div className="small fw-semibold">
            SCBC Business Consultants
          </div>
          <div className="small text-muted mt-1">
            ITFB Module
          </div>
        </div>
      </aside>
    </>
  );
}
