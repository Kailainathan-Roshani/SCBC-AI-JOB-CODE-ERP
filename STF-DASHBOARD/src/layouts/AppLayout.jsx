import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  Files,
  FileSpreadsheet,
  FolderOpen,
  History,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import FlashMessages from '../components/FlashMessages';

export default function AppLayout() {
  const {
    pendingFilingsCount,
    unreadNotificationsCount,
    backendStatus,
    storageStatus,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <>
      <FlashMessages />
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="row" style={{ gap: '.75rem' }}>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation sidebar"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <Link to="/" className="brand" onClick={closeSidebar}>
              <div className="brand-logo-box">STF</div>
              <div className="brand-text">
                <strong>STF - SSCL Filing</strong>
                <small>INCOME TAX DIVISION</small>
              </div>
            </Link>
          </div>

          <div className="row" style={{ gap: '.65rem' }}>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => {
                closeSidebar();
                navigate('/filings/new');
              }}
            >
              <Plus size={15} /> New STF Filing
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                closeSidebar();
                navigate('/notifications');
              }}
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={17} />
              {unreadNotificationsCount > 0 && (
                <span className="dot-count">{unreadNotificationsCount}</span>
              )}
            </button>

          </div>
        </div>
      </header>

      <div className="portal">
        {sidebarOpen && (
          <div className="sidebar-overlay no-print" onClick={closeSidebar} />
        )}

        <aside className={`sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
          <div className="side-title">
            <span>Job Code: No. 20</span>
            <span className="badge gold" style={{ fontSize: '.65rem' }}>
              SSCL
            </span>
          </div>

          <div className="label">OVERVIEW</div>
          <NavLink to="/" end onClick={closeSidebar}>
            <span className="nav-left">
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </span>
          </NavLink>

          <div className="label">COMPANIES</div>
          <NavLink to="/companies" end onClick={closeSidebar}>
            <span className="nav-left">
              <Building2 size={16} />
              <span>All Companies</span>
            </span>
          </NavLink>
          <NavLink to="/companies/register" onClick={closeSidebar}>
            <span className="nav-left">
              <FilePlus2 size={16} />
              <span>Register Company</span>
            </span>
          </NavLink>

          <div className="label">STF FILING</div>
          <NavLink to="/filings/new" onClick={closeSidebar}>
            <span className="nav-left">
              <FileSpreadsheet size={16} />
              <span>New STF Filing</span>
            </span>
          </NavLink>
          <NavLink to="/filings" end onClick={closeSidebar}>
            <span className="nav-left">
              <Files size={16} />
              <span>All STF Filings</span>
            </span>
          </NavLink>
          <NavLink to="/filings/pending" onClick={closeSidebar}>
            <span className="nav-left">
              <Clock size={16} />
              <span>Pending Filings</span>
            </span>
            <span className="pill">{pendingFilingsCount}</span>
          </NavLink>
          <NavLink to="/filings/filed" onClick={closeSidebar}>
            <span className="nav-left">
              <ClipboardCheck size={16} />
              <span>Filed Returns</span>
            </span>
          </NavLink>
          <NavLink to="/filings/history" onClick={closeSidebar}>
            <span className="nav-left">
              <History size={16} />
              <span>Filing History</span>
            </span>
          </NavLink>

          <div className="label">RECORDS</div>
          <NavLink to="/documents" onClick={closeSidebar}>
            <span className="nav-left">
              <FolderOpen size={16} />
              <span>Documents</span>
            </span>
          </NavLink>
          <NavLink to="/reports" onClick={closeSidebar}>
            <span className="nav-left">
              <BarChart3 size={16} />
              <span>Reports & Analytics</span>
            </span>
          </NavLink>
          <NavLink to="/notifications" onClick={closeSidebar}>
            <span className="nav-left">
              <Bell size={16} />
              <span>Notifications</span>
            </span>
            {unreadNotificationsCount > 0 && (
              <span className="pill">{unreadNotificationsCount}</span>
            )}
          </NavLink>

          <div className="label">ADMINISTRATION</div>
          <NavLink to="/audit-logs" onClick={closeSidebar}>
            <span className="nav-left">
              <ShieldCheck size={16} />
              <span>Audit Logs</span>
            </span>
          </NavLink>
          <NavLink to="/settings" onClick={closeSidebar}>
            <span className="nav-left">
              <Settings size={16} />
              <span>Settings & STF Rules</span>
            </span>
          </NavLink>


          <div
            style={{
              marginTop: '1.25rem',
              padding: '.75rem',
              borderRadius: 12,
              border: '1px solid var(--line)',
              background: 'rgba(17, 24, 39, .55)',
              fontSize: '.74rem',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: '.25rem' }}>
              Environment Status
            </div>
            <div className="muted">
              Data:{' '}
              <strong style={{ color: backendStatus.firestoreConnected ? 'var(--emerald)' : 'var(--gold)' }}>
                {backendStatus.firestoreConnected ? 'Firestore Live' : 'Local IndexedDB'}
              </strong>
            </div>
            <div className="muted">
              Files:{' '}
              <strong style={{ color: storageStatus.available ? 'var(--emerald)' : 'var(--cyan)' }}>
                {storageStatus.available ? 'Firebase Storage' : 'Local Dev Fallback'}
              </strong>
            </div>
          </div>
        </aside>

        <main className="main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
