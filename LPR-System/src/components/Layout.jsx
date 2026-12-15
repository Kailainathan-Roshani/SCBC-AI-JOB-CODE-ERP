import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import formFields from '../config/formFields.json';

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const make = (paths) =>
  function Icon({ size = 18, ...rest }) {
    return (
      <svg {...base} width={size} height={size} {...rest}>
        {paths}
      </svg>
    );
  };

const HomeIcon = make(
  <>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5 10v10h14V10" />
    <path d="M10 20v-6h4v6" />
  </>
);

const DocIcon = make(
  <>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h6" />
  </>
);

const PencilIcon = make(
  <>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </>
);

const ClockIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>
);

const CheckCircleIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12.5 3 3 5-6" />
  </>
);

const CalendarIcon = make(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>
);

const EyeIcon = make(
  <>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </>
);

const PrinterIcon = make(
  <>
    <path d="M7 9V3h10v6" />
    <rect x="3" y="9" width="18" height="8" rx="2" />
    <path d="M7 14h10v7H7z" />
  </>
);

const SearchIcon = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>
);



export default function Layout() {
  const location = useLocation();
  const [sidebarSlot, setSidebarSlot] = useState(null);
  const onWizard = location.pathname === '/client/new';

  return (
    <div className="min-h-screen flex flex-col app-shell">
      <header className="topbar justify-between">
        <div className="flex items-center gap-3">
          <div className="brand-mark">LPR</div>
          <div className="brand-title">Loan Purpose Report Portal</div>
        </div>

        <nav className="topnav">
          <NavLink to="/dashboard">Dashboard</NavLink>
        </nav>
      </header>

      <div className="portal flex-1">
        <aside className="sidebar">
          <div className="sidebar-heading">Report Sections</div>
          <nav className="flex flex-col gap-1">
            <NavLink to="/dashboard">
              <HomeIcon />
              <span>Dashboard</span>
            </NavLink>
            {!onWizard &&
              formFields.sections.map((section, idx) => (
                <Link key={section.id} to={`/client/new?step=${idx}`}>
                  {section.title}
                </Link>
              ))}
            <div ref={setSidebarSlot} className="flex flex-col gap-1" />
          </nav>
          <p className="sidebar-note">
            Complete each section before submitting the report.
          </p>
        </aside>

        <main className="main">
          <Outlet context={{ sidebarSlot }} />
        </main>
      </div>
    </div>
  );
}