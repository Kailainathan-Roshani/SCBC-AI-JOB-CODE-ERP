import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';

export default function Sidebar({ open, onClose }) {
  const {
    activeStaffList,
    workingAsStaffId,
    setWorkingAsStaffId,
    pendingFilingsCount,
    unreadNotificationsCount,
  } = useITFA();

  const linkCls = ({ isActive }) => `side-link${isActive ? ' active' : ''}`;

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop${open ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar${open ? ' open' : ''}`} aria-label="ITFA Navigation">
        <div className="sidebar-nav-sections">
          {/* OVERVIEW */}
          <div className="sidebar-section">
            <div className="label">OVERVIEW</div>
            <NavLink to="/" end className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-speedometer2" />
                <span>Dashboard</span>
              </span>
            </NavLink>
          </div>

          {/* TAXPAYERS */}
          <div className="sidebar-section">
            <div className="label">TAXPAYERS</div>
            <NavLink to="/taxpayers" end className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-people" />
                <span>All Taxpayers</span>
              </span>
            </NavLink>
            <NavLink to="/taxpayers/new" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-person-plus" />
                <span>Register Taxpayer</span>
              </span>
            </NavLink>
          </div>

          {/* ITFA FILING */}
          <div className="sidebar-section">
            <div className="label">ITFA FILING</div>
            <NavLink to="/filings/new" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-file-earmark-plus" />
                <span>New ITFA Filing</span>
              </span>
            </NavLink>
            <NavLink to="/filings" end className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-folder2-open" />
                <span>All ITFA Filings</span>
              </span>
            </NavLink>
            <NavLink to="/filings/pending" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-hourglass-split" />
                <span>Pending Filings</span>
              </span>
              {pendingFilingsCount > 0 && (
                <span className="pill">{pendingFilingsCount}</span>
              )}
            </NavLink>
            <NavLink to="/filings/filed" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-check2-circle" />
                <span>Filed Returns</span>
              </span>
            </NavLink>
            <NavLink to="/filing-history" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-clock-history" />
                <span>Filing History</span>
              </span>
            </NavLink>
          </div>

          {/* RECORDS */}
          <div className="sidebar-section">
            <div className="label">RECORDS</div>
            <NavLink to="/documents" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-file-earmark-text" />
                <span>Documents</span>
              </span>
            </NavLink>
            <NavLink to="/reports" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-bar-chart-line" />
                <span>Reports &amp; Analytics</span>
              </span>
            </NavLink>
            <NavLink to="/notifications" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-bell" />
                <span>Notifications</span>
              </span>
              {unreadNotificationsCount > 0 && (
                <span className="pill">{unreadNotificationsCount}</span>
              )}
            </NavLink>
          </div>

          {/* ADMINISTRATION */}
          <div className="sidebar-section">
            <div className="label">ADMINISTRATION</div>
            <NavLink to="/staff" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-person-badge" />
                <span>Staff</span>
              </span>
            </NavLink>
            <NavLink to="/audit-logs" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-shield-check" />
                <span>Audit Logs</span>
              </span>
            </NavLink>
            <NavLink to="/settings" className={linkCls} onClick={handleNavClick}>
              <span className="side-link-left">
                <i className="bi bi-sliders" />
                <span>Settings &amp; ITFA Rules</span>
              </span>
            </NavLink>
          </div>
        </div>

        {/* WORKING AS */}
        <div className="sidebar-working-as">
          <div className="label mt-1">WORKING AS</div>
          <div className="working-as-box">
            <label
              htmlFor="workingAsSelector"
              className="d-block small muted mb-1"
              style={{ fontSize: '0.73rem' }}
            >
              Staff Identity (Manual Selector)
            </label>
            {activeStaffList.length === 0 ? (
              <div className="small text-warning">
                No active staff records found.{' '}
                <Link to="/staff" onClick={handleNavClick} className="text-info text-decoration-underline">
                  Add Staff
                </Link>
              </div>
            ) : (
              <select
                id="workingAsSelector"
                value={workingAsStaffId}
                onChange={(e) => setWorkingAsStaffId(e.target.value)}
                aria-label="Working As Staff Selector"
              >
                <option value="">— Select Staff Identity —</option>
                {activeStaffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.staffCode || s.designation || 'Staff'})
                  </option>
                ))}
              </select>
            )}
            <small className="d-block mt-1 muted" style={{ fontSize: '0.69rem' }}>
              Used for filing attribution &amp; audit logs (not authentication).
            </small>
          </div>

          <NavLink to="/profile" className={linkCls} onClick={handleNavClick}>
            <span className="side-link-left">
              <i className="bi bi-person-circle" />
              <span>My Profile</span>
            </span>
          </NavLink>
        </div>
      </aside>
    </>
  );
}
