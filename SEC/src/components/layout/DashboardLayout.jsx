import { useState, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ChevronRight, Settings } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import { markNotificationAsRead, markAllNotificationsAsRead } from '../../services/notificationService';
import { Sidebar } from './Sidebar';
import { NotificationBell } from './NotificationBell';
import { SearchBar } from '../common/SearchBar';
import './DashboardLayout.css';

const ROUTE_TITLES = {
  '/': 'Executive Dashboard',
  '/companies': 'Company Management',
  '/appointed-companies': 'Appointed Companies',
  '/resolutions': 'Resolutions',
  '/meetings': 'Meetings',
  '/agenda': 'Meeting Agenda',
  '/minutes': 'Meeting Minutes',
  '/approvals': 'Resolution Approvals',
  '/directors': 'Directors & Participants',
  '/coordination': 'Coordination Tasks',
  '/action-items': 'Action Items & Follow-ups',
  '/documents': 'Document Management',
  '/reports': 'Reports & Analytics',
  '/notifications': 'Notifications & Reminders',
  '/settings': 'Settings',
};

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useSystemSettings();

  const { data: notifications } = useRealtimeCollection(COLLECTIONS.NOTIFICATIONS, {
    maxResults: 60,
  });

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const breadcrumbs = useMemo(() => {
    const segments = location.pathname.split('/').filter(Boolean);
    const items = [{ path: '/', label: ROUTE_TITLES['/'] }];
    let current = '';
    for (const seg of segments) {
      current += `/${seg}`;
      const label =
        ROUTE_TITLES[current] ||
        seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
      items.push({ path: current, label });
    }
    return items;
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    navigate(`/reports?search=${encodeURIComponent(globalSearch.trim())}`);
  };

  return (
    <div className="portal-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        unreadCount={unreadCount}
      />

      <div className="portal-content">
        <header className="topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>

            <nav className="breadcrumbs" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.path} className="breadcrumb-item">
                  {idx > 0 && <ChevronRight size={14} className="muted" />}
                  {idx === breadcrumbs.length - 1 ? (
                    <strong>{crumb.label}</strong>
                  ) : (
                    <Link to={crumb.path}>{crumb.label}</Link>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <div className="topbar-right">
            <form onSubmit={handleSearchSubmit} className="topbar-search">
              <SearchBar
                value={globalSearch}
                onChange={setGlobalSearch}
                placeholder="Search reports..."
              />
            </form>

            <NotificationBell
              notifications={notifications}
              onMarkRead={(id) => markNotificationAsRead(id)}
              onMarkAllRead={() => markAllNotificationsAsRead(notifications)}
            />

            <Link to="/settings" className="topbar-org-pill" title="System Settings">
              <Settings size={16} className="gold-text" />
              <span className="topbar-org-name">
                {settings.organizationName || 'SEC Workspace'}
              </span>
            </Link>
          </div>
        </header>

        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
