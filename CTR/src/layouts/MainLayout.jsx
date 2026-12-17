import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CTR_MODULE_CODE, CTR_MODULE_TITLE, CTR_ROLES } from '../modules/ctr/constants';
import { useCTRUser } from '../modules/ctr/hooks/useCTRUser';

const NAV_ITEMS = [
  { to: '/', label: 'CTR Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/applications', label: 'Applications', icon: 'bi-folder2-open' },
  { to: '/applications/new', label: 'New Application', icon: 'bi-plus-square' },
  { to: '/documents', label: 'Documents', icon: 'bi-file-earmark-check' },
  { to: '/payments', label: 'Payments & Fees', icon: 'bi-cash-stack' },
  { to: '/activity', label: 'Activity History', icon: 'bi-clock-history' },
  { to: '/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
];

export default function MainLayout({ children, basePath = '' }) {
  const { role, isAdmin, canSwitchTestRole, switchTestRole } = useCTRUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const resolveRoute = (path) => {
    if (!basePath) return path;
    if (path === '/') return basePath;
    return `${basePath}${path}`;
  };

  return (
    <div className="ctr-shell">
      <div className="ctr-skyline-layer" aria-hidden="true" />

      <div className="ctr-shell-inner">
        <aside className="ctr-sidebar">
          <div>
            <div className="ctr-brand-block">
              <div className="d-flex align-items-center justify-content-between">
                <span className="ctr-brand-code">
                  <i className="bi bi-building-check" />
                  SCBC {CTR_MODULE_CODE}
                </span>
                <button
                  type="button"
                  className="btn btn-sm ctr-btn-navy d-lg-none"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-label="Toggle navigation menu"
                >
                  <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'}`} />
                </button>
              </div>
              <h1 className="ctr-brand-title">CTR Dashboard</h1>
              <div className="ctr-brand-subtitle">Corporate Tax Registration</div>
            </div>

            <nav className={`ctr-nav-list ${mobileMenuOpen ? 'd-flex' : 'd-none d-lg-flex'}`}>
              {NAV_ITEMS.map((item) => {
                const target = resolveRoute(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={target}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `ctr-nav-link ${isActive ? 'active' : ''}`}
                  >
                    <i className={`bi ${item.icon}`} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className={`ctr-sidebar-footer ${mobileMenuOpen ? 'd-block' : 'd-none d-lg-block'}`}>
            <div className="ctr-role-card">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="ctr-role-pill">
                  <i className={`bi ${isAdmin ? 'bi-shield-check' : 'bi-person-badge'}`} />
                  {isAdmin ? 'Admin Role' : 'Staff Role'}
                </span>
                <span className="small text-secondary" style={{ fontSize: '0.72rem' }}>
                  {location.pathname === '/' ? 'Dashboard' : 'Active'}
                </span>
              </div>

              {canSwitchTestRole ? (
                <div>
                  <div className="small mb-2" style={{ color: '#9fb2cc', fontSize: '0.75rem' }}>
                    Authorized Test Session Role
                  </div>
                  <div className="btn-group w-100" role="group" aria-label="Switch CTR Test Role">
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        role === CTR_ROLES.STAFF ? 'ctr-btn-gold' : 'ctr-btn-navy'
                      }`}
                      onClick={() => switchTestRole(CTR_ROLES.STAFF)}
                    >
                      Staff
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        role === CTR_ROLES.ADMIN ? 'ctr-btn-gold' : 'ctr-btn-navy'
                      }`}
                      onClick={() => switchTestRole(CTR_ROLES.ADMIN)}
                    >
                      Admin
                    </button>
                  </div>
                </div>
              ) : (
                <div className="small" style={{ color: '#9fb2cc', fontSize: '0.75rem' }}>
                  {isAdmin
                    ? 'Full verification, RAMIS & TIN control'
                    : 'Draft, edit & submission access'}
                </div>
              )}
            </div>
          </div>
        </aside>

        <main className="ctr-main-column">{children}</main>
      </div>
    </div>
  );
}
