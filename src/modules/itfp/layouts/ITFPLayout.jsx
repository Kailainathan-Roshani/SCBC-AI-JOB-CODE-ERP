import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Calculator,
  FilePlus2,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { useITFPUser } from '../context/ITFPUserContext.jsx';
import { itfpSubNavItems } from '../index.jsx';

const ICONS = {
  dashboard: LayoutDashboard,
  customers: Users,
  new: FilePlus2,
  calc: Calculator,
  documents: FolderOpen,
  history: History,
  reports: BarChart3,
  settings: Settings,
};

export default function ITFPLayout() {
  const { name, role } = useITFPUser();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/itfp') return location.pathname === '/itfp' || location.pathname === '/itfp/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="itfp-shell">
      <header className="itfp-topbar">
        <div className="itfp-brand">
          <span className="itfp-badge-code">ITFP</span>
          <div>
            <h1>Individual Tax Filing Dashboard</h1>
            <small>Annual Sri Lankan Assessment-Year Filing Module · SCBC ERP</small>
          </div>
        </div>
        <div className="itfp-topbar-actions">
          <a
            className="itfp-btn"
            href="/sops/ITFP.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FileText size={14} /> ITFP SOP PDF
          </a>
          <span className="itfp-badge itfp-badge-progress">
            {name || 'Staff'} · {role === 'admin' ? 'Admin' : 'Staff'}
          </span>
        </div>
      </header>

      <div className="itfp-body">
        <aside className="itfp-sidebar" aria-label="ITFP Navigation">
          <div className="itfp-nav-label">ITFP Navigation</div>
          {itfpSubNavItems
            .filter((item) => !item.roles || item.roles.includes(role))
            .map((item) => {
              const Icon = ICONS[item.icon] || LayoutDashboard;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`itfp-nav-item ${isActive(item.path) ? 'active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </aside>

        <section className="itfp-content">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
