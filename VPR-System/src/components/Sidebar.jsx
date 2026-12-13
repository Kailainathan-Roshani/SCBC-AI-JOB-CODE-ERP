import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { SECTIONS } from '../lib/formSchema';

export default function Sidebar({ open, onNavigate }) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const onForm = pathname === '/form';
  const activeStep = Number(searchParams.get('step') ?? 0);

  return (
    <aside className={`sidebar no-print${open ? ' open' : ''}`}>
      <div className="side-title">Report Sections</div>
      <nav aria-label="Report sections">
        <NavLink
          to="/review"
          onClick={onNavigate}
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <span className="sidebar-link-main">
            <FiHome className="sidebar-icon" />
            <span>Dashboard</span>
          </span>
        </NavLink>

        {SECTIONS.map((section, idx) => {
          const isActive = onForm && activeStep === idx;
          return (
            <Link
              key={section.key}
              to={`/form?step=${idx}`}
              onClick={onNavigate}
              className={isActive ? 'active' : undefined}
            >
              <span className="sidebar-link-main">
                <span>{section.label.replace(/^\d+\.\s*/, '')}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <p className="sidebar-note">Complete each section before submitting the report.</p>
    </aside>
  );
}