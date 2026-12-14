import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  BriefcaseBusiness,
  FileCheck2,
  CalendarClock,
  ListChecks,
  FileText,
  ShieldCheck,
  Users,
  Workflow,
  CheckSquare,
  FolderArchive,
  BarChart3,
  Bell,
  Settings,
  X,
} from 'lucide-react';
import './Sidebar.css';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Corporate Entities',
    items: [
      { label: 'Company Management', to: '/companies', icon: Building2 },
      { label: 'Appointed Companies', to: '/appointed-companies', icon: BriefcaseBusiness },
      { label: 'Directors & Participants', to: '/directors', icon: Users },
    ],
  },
  {
    label: 'Resolutions & Meetings',
    items: [
      { label: 'Resolutions', to: '/resolutions', icon: FileCheck2 },
      { label: 'Resolution Approvals', to: '/approvals', icon: ShieldCheck },
      { label: 'Meetings', to: '/meetings', icon: CalendarClock },
      { label: 'Meeting Agenda', to: '/agenda', icon: ListChecks },
      { label: 'Meeting Minutes', to: '/minutes', icon: FileText },
    ],
  },
  {
    label: 'Coordination & Files',
    items: [
      { label: 'Coordination', to: '/coordination', icon: Workflow },
      { label: 'Action Items', to: '/action-items', icon: CheckSquare },
      { label: 'Documents', to: '/documents', icon: FolderArchive },
    ],
  },
  {
    label: 'Analytics & System',
    items: [
      { label: 'Reports', to: '/reports', icon: BarChart3 },
      { label: 'Notifications', to: '/notifications', icon: Bell, showUnread: true },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar({ isOpen, onClose, unreadCount = 0 }) {
  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar no-print ${isOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-head">
          <Link to="/" className="brand" onClick={onClose}>
            <span className="brand-badge">SEC</span>
            <span className="brand-text">
              <strong>SEC PORTAL</strong>
              <small>Resolutions &amp; Meetings</small>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => (isActive ? 'active' : '')}
                  >
                    <span className="sidebar-link-inner">
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </span>
                    {item.showUnread && unreadCount > 0 && (
                      <span className="pill">{unreadCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
