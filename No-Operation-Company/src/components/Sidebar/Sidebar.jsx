import {
  BarChart3,
  Building2,
  Calendar,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FileEdit,
  FilePlus2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Paperclip,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import '../Header/Navigation.css';

export function Sidebar({
  stats = { total: 0, draft: 0, submitted: 0 },
  collapsed = false,
  mobileOpen = false,
  onToggleCollapse,
  onCloseMobile,
}) {
  const { pathname, search } = useLocation();

  const searchParams = new URLSearchParams(search);
  const isNewForm = pathname === '/form' && searchParams.get('new') === '1';
  const rawStep = searchParams.get('step');
  const activeStepIndex =
    pathname.startsWith('/form') && !isNewForm
      ? rawStep !== null && !Number.isNaN(Number(rawStep))
        ? Number(rawStep)
        : 0
      : -1;

  const isRecordsActive =
    pathname === '/applications' ||
    (pathname.startsWith('/applications/') &&
      !pathname.startsWith('/applications/drafts') &&
      !pathname.startsWith('/applications/submitted'));

  const sections = [
    {
      heading: 'Overview',
      items: [
        {
          label: 'Dashboard',
          to: '/',
          icon: LayoutDashboard,
          isActive: pathname === '/',
        },
        {
          label: 'New CTFN Application',
          to: '/form?new=1',
          icon: FilePlus2,
          isActive: isNewForm,
        },
      ],
    },
    {
      heading: 'CTFN Form Sections',
      items: [
        {
          label: 'Company Details',
          to: '/form?step=0',
          icon: Building2,
          isActive: activeStepIndex === 0,
        },
        {
          label: 'Financial Year Details',
          to: '/form?step=1',
          icon: Calendar,
          isActive: activeStepIndex === 1,
        },
        {
          label: 'No Operation Details',
          to: '/form?step=2',
          icon: Clock,
          isActive: activeStepIndex === 2,
        },
        {
          label: 'Director Details',
          to: '/form?step=3',
          icon: Users,
          isActive: activeStepIndex === 3,
        },
        {
          label: 'Secretary Details',
          to: '/form?step=4',
          icon: UserCheck,
          isActive: activeStepIndex === 4,
        },
        {
          label: 'Document Attachments',
          to: '/form?step=5',
          icon: Paperclip,
          isActive: activeStepIndex === 5,
        },
        {
          label: 'Declaration',
          to: '/form?step=6',
          icon: FileText,
          isActive: activeStepIndex === 6,
        },
        {
          label: 'Review & Submit',
          to: '/form?step=7',
          icon: ClipboardCheck,
          isActive: activeStepIndex === 7,
        },
      ],
    },
    {
      heading: 'Applications',
      items: [
        {
          label: 'Draft Applications',
          to: '/applications/drafts',
          icon: FileEdit,
          count: stats.draft,
          isActive: pathname === '/applications/drafts',
        },
        {
          label: 'Submitted Applications',
          to: '/applications/submitted',
          icon: FileCheck2,
          count: stats.submitted,
          isActive: pathname === '/applications/submitted',
        },
        {
          label: 'Application Records',
          to: '/applications',
          icon: FolderKanban,
          count: stats.total,
          isActive: isRecordsActive,
        },
      ],
    },
    {
      heading: 'Administration',
      items: [
        {
          label: 'Reports',
          to: '/reports',
          icon: BarChart3,
          isActive: pathname === '/reports',
        },
        {
          label: 'Settings',
          to: '/settings',
          icon: Settings,
          isActive: pathname === '/settings',
        },
      ],
    },
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        <div className="sidebar-head">
          <span className="side-title">Navigation</span>

          <button
            type="button"
            className="sidebar-toggle"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>

          <button
            type="button"
            className="sidebar-toggle sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-scroll" aria-label="Primary Navigation">
          {sections.map((section) => (
            <div key={section.heading} className="sidebar-group">
              <div className="label">{section.heading}</div>
              <div className="sidebar-list">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      title={item.label}
                      onClick={onCloseMobile}
                      className={() => (item.isActive ? 'active' : '')}
                    >
                      <span className="sidebar-link-main">
                        <span className="sidebar-link-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className="sidebar-link-text">{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span className="pill">{item.count}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
