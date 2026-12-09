import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Building2,
  FilePlus2,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
} from 'lucide-react';
import { useF03User } from '../context/F03UserContext.jsx';
import { f03SubNavItems } from '../index.jsx';

const ICONS = {
  dashboard: LayoutDashboard,
  records: Building2,
  new: FilePlus2,
  documents: FolderOpen,
  history: History,
};

export default function F03Layout() {
  const { name, role } = useF03User();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/f03') return location.pathname === '/f03' || location.pathname === '/f03/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="f03-shell">
      <header className="f03-topbar">
        <div className="f03-brand">
          <span className="f03-code-pill">F03</span>
          <div>
            <h1>Form 03 – Company Name Change Dashboard</h1>
            <small>Corporate Legal Division · S&amp;C Business Consultants (Pvt) Ltd</small>
          </div>
        </div>
        <div className="f03-topbar-right">
          <a
            className="f03-btn"
            href="/sops/F03.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FileText size={14} /> F03 SOP PDF
          </a>
          <span className="f03-badge f03-badge-prior">
            {name || 'Staff'} · {role === 'admin' ? 'Admin' : 'Staff'}
          </span>
        </div>
      </header>

      <div className="f03-body">
        <aside className="f03-sidebar" aria-label="F03 Navigation">
          <div className="f03-nav-label">F03 Navigation</div>
          {f03SubNavItems
            .filter((item) => !item.roles || item.roles.includes(role))
            .map((item) => {
              const Icon = ICONS[item.icon] || LayoutDashboard;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`f03-nav-link ${isActive(item.path) ? 'active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </aside>

        <section className="f03-content">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
