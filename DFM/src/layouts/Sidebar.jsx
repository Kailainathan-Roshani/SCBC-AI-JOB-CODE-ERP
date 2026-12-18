import { NavLink } from 'react-router-dom';
import {
  Activity,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  X,
} from 'lucide-react';
import {
  DFM_BASE_PATH,
  MODULE_CODE,
  MODULE_DIVISION,
  ROLES,
} from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Sidebar({ isOpen, onClose, kpis }) {
  const { role } = useAuth();
  const isStaff = role === ROLES.STAFF;

  const navItems = [
    {
      to: DFM_BASE_PATH,
      label: 'DFM Dashboard',
      icon: LayoutDashboard,
      end: true,
      count: kpis?.total,
    },
    ...(isStaff
      ? [
          {
            to: `${DFM_BASE_PATH}/new`,
            label: 'New DFM Record',
            icon: FilePlus2,
            end: true,
          },
        ]
      : []),
    {
      to: `${DFM_BASE_PATH}/review`,
      label: role === ROLES.ADMIN ? 'Review Queue' : 'Pending Review',
      icon: ClipboardCheck,
      end: true,
      count: kpis?.pendingReview,
    },
    {
      to: `${DFM_BASE_PATH}/activity`,
      label: 'Activity History',
      icon: Activity,
      end: true,
    },
  ];

  return (
    <>
      <div
        className={`scbc-sidebar-backdrop ${isOpen ? 'show' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`scbc-sidebar ${isOpen ? 'open' : ''}`} aria-label="DFM Navigation">
        <div className="scbc-sidebar-header d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <span className="scbc-brand-mark">{MODULE_CODE}</span>
            <div className="min-w-0">
              <div className="scbc-brand-title text-truncate">DFM Module</div>
              <div className="scbc-brand-subtitle text-truncate">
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
          <div className="scbc-nav-section-label">Daily Finance &amp; Monitoring</div>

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
                <span className="d-flex align-items-center gap-2 text-truncate">
                  <Icon size={17} />
                  <span className="text-truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="scbc-nav-count">{item.count}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="scbc-sidebar-footer">
          <div className="small fw-semibold text-white">SCBC Unified Portal</div>
          <div className="small text-secondary mt-1">{MODULE_DIVISION}</div>
        </div>
      </aside>
    </>
  );
}
