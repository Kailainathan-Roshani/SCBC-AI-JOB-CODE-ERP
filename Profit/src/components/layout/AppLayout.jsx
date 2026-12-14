import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calculator,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Menu,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { isFirebaseConfigured } from '../../firebase/config';

export const SIDEBAR_NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, num: '00', group: 'Overview' },
  { path: '/income', label: 'Income Management', icon: TrendingUp, num: '01', group: 'Transactions' },
  { path: '/expenses', label: 'Expense Management', icon: Receipt, num: '02', group: 'Transactions' },
  { path: '/sales', label: 'Sales Management', icon: ShoppingBag, num: '03', group: 'Transactions' },
  { path: '/purchases', label: 'Purchase Management', icon: Landmark, num: '04', group: 'Transactions' },
  { path: '/profit-loss', label: 'Profit & Loss Calculation', icon: Calculator, num: '05', group: 'Analytics & Statements' },
  { path: '/reports', label: 'Financial Reports', icon: FileSpreadsheet, num: '06', group: 'Analytics & Statements' },
  { path: '/users', label: 'User Management', icon: Users, num: '07', group: 'Administration' },
  { path: '/settings', label: 'Settings', icon: Settings, num: '08', group: 'Administration' },
];

const GROUPS = ['Overview', 'Transactions', 'Analytics & Statements', 'Administration'];

export default function AppLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings, globalSearch, setGlobalSearch, notifications } = useSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const activeItem =
    SIDEBAR_NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ||
    SIDEBAR_NAV_ITEMS[0];

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const initials = (settings.companyName || 'AL')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

  return (
    <div className="app-root">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle Navigation"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <div className="brand">
              <div className="brand-mark">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt="Company Logo" />
                ) : (
                  <BarChart3 size={20} strokeWidth={2.4} />
                )}
              </div>
              <div className="brand-text">
                <strong>{settings.companyName || 'Aurelia Ledger'}</strong>
                <small>Profit &amp; Loss Suite</small>
              </div>
            </div>

            <span className="topbar-divider" />

            <div className="page-heading-group">
              <h1 className="page-title">{activeItem.label}</h1>
              <div className="page-breadcrumb">
                <span>Corporate Ledger</span>
                <span>/</span>
                <span style={{ color: 'var(--gold)' }}>{activeItem.label}</span>
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-search">
              <Search size={15} className="topbar-search-icon" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search current module..."
                aria-label="Search current module"
              />
            </div>

            <div className="popover-wrapper" ref={notifRef}>
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {notifications.length > 0 && <span className="notif-badge" />}
              </button>

              {notifOpen && (
                <div className="topbar-dropdown">
                  <div className="dropdown-header">
                    <span>Activity &amp; System Alerts</span>
                    <span className="badge cyan">{notifications.length}</span>
                  </div>
                  <div className="dropdown-list">
                    {notifications.map((n) => (
                      <div key={n.id} className="dropdown-item">
                        <div className="dropdown-item-title">{n.title}</div>
                        <div>{n.detail}</div>
                        <div className="dropdown-item-time">{n.time}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="popover-wrapper" ref={profileRef}>
              <button
                type="button"
                className="profile-trigger"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Corporate Profile"
              >
                <div className="profile-avatar">{initials || 'AL'}</div>
                <div className="profile-meta">
                  <div className="profile-name">Corporate Finance</div>
                  <div className="profile-role">Direct Workspace</div>
                </div>
              </button>

              {profileOpen && (
                <div className="topbar-dropdown" style={{ width: '250px' }}>
                  <div className="dropdown-header">
                    <span>{settings.companyName || 'Aurelia Ledger Corp'}</span>
                  </div>
                  <div className="dropdown-list">
                    <div className="dropdown-item">
                      <div className="dropdown-item-title">Active Currency</div>
                      <div>{settings.currency || 'USD'}</div>
                    </div>
                    <div className="dropdown-item">
                      <div className="dropdown-item-title">Default Tax Rate</div>
                      <div>{settings.defaultTaxRate ?? 10}%</div>
                    </div>
                    <div className="dropdown-item">
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ width: '100%', justifyContent: 'center' }}
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                      >
                        <Settings size={14} />
                        Open Corporate Settings
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="portal portal-shell">
        <aside
          className={`sidebar portal-sidebar ${sidebarOpen ? 'open' : ''}`}
          aria-label="Primary Navigation"
        >
          <div>
            <div className="side-title">Financial Control</div>

            {GROUPS.map((group) => (
              <div key={group}>
                <div className="label">{group}</div>
                <nav className="sidebar-nav-group">
                  {SIDEBAR_NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => (isActive ? 'active' : '')}
                      >
                        <Icon className="nav-item-icon" size={17} />
                        <span>{item.label}</span>
                        <span className="nav-item-index">{item.num}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          <div className="sidebar-footer">
            <div className="connection-pill">
              <span
                className={`status-dot ${isFirebaseConfigured ? 'connected' : 'unconfigured'}`}
              />
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                  {isFirebaseConfigured ? 'Firestore Active' : 'Firebase Unconfigured'}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                  Currency: {settings.currency || 'USD'} • Tax {settings.defaultTaxRate ?? 10}%
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main className="main portal-main">
          {!isFirebaseConfigured && (
            <div className="notice config-banner no-print" role="status">
              <div className="config-banner-info">
                <AlertTriangle size={20} color="#EAB308" style={{ flexShrink: 0 }} />
                <div>
                  <strong>Firebase Environment Not Configured:</strong> Copy{' '}
                  <code className="mono">.env.example</code> to <code className="mono">.env</code>{' '}
                  with your Cloud Firestore &amp; Firebase Storage credentials to persist records.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => navigate('/settings')}
              >
                View Diagnostics
              </button>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
