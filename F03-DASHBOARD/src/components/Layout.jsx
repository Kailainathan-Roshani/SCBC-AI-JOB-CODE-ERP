import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AlertTriangle, BarChart3, Bell, Building2, CheckCircle2, Clock, FilePlus2, FolderOpen, History,
  LayoutDashboard, Menu, ScrollText, Settings, ShieldCheck, Table2, UserCircle, UserPlus, Users, X,
} from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { PENDING_STATUSES } from '../utils/constants';
import { isFirebaseConfigured, NOT_CONFIGURED_MESSAGE, usingEmulator } from '../services/firebase';

const TITLES = [
  [/^\/$/, 'Dashboard'], [/^\/companies$/, 'All Companies'], [/^\/companies\/register/, 'Register Company'],
  [/^\/new/, 'New F03 Filing'], [/^\/records/, 'All Filings'], [/^\/pending/, 'Pending Filings'],
  [/^\/completed/, 'Completed Filings'], [/^\/approved/, 'Approved Applications'], [/^\/rejected/, 'Rejected / Resubmission'],
  [/^\/history/, 'Filing History'], [/^\/documents/, 'Documents'], [/^\/reports/, 'Reports & Analytics'],
  [/^\/notifications/, 'Notifications'], [/^\/staff/, 'Staff'], [/^\/audit/, 'Audit Logs'], [/^\/settings/, 'Settings & F03 Rules'],
  [/^\/profile/, 'My Profile'], [/^\/applications\/[^/]+\/edit/, 'Edit F03 Application'], [/^\/applications\//, 'Application Details'],
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { applications, staff, current, selectedInactive, setWorkingAs, workingAsId, unread, loading } = useApplications();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const title = (TITLES.find(([re]) => re.test(pathname)) || [null, 'F03'])[1];
  const pending = applications.filter((a) => PENDING_STATUSES.includes(a.status)).length;
  const completed = applications.filter((a) => a.status === 'Completed').length;
  const active = staff.filter((s) => s.status === 'Active');

  const sections = [
    ['Overview', [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }]],
    ['Companies', [
      { to: '/companies', label: 'All Companies', icon: Building2, end: true },
      { to: '/companies/register', label: 'Register Company', icon: UserPlus },
    ]],
    ['F03 Filing', [
      { to: '/new', label: 'New F03 Filing', icon: FilePlus2 },
      { to: '/records', label: 'All Filings', icon: Table2, n: applications.length },
      { to: '/pending', label: 'Pending Filings', icon: Clock, n: pending },
      { to: '/completed', label: 'Completed Filings', icon: CheckCircle2, n: completed },
      { to: '/history', label: 'Filing History', icon: History },
    ]],
    ['Records', [
      { to: '/documents', label: 'Documents', icon: FolderOpen },
      { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/notifications', label: 'Notifications', icon: Bell, n: unread },
    ]],
    ['Administration', [
      { to: '/staff', label: 'Staff', icon: Users },
      { to: '/audit', label: 'Audit Logs', icon: ScrollText },
      { to: '/settings', label: 'Settings & F03 Rules', icon: Settings },
    ]],
  ];

  const onWorkingAs = (e) => setWorkingAs(e.target.value);
  const needsStaff = !loading && isFirebaseConfigured && !current;

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="container wide">
          <button type="button" className="menu-btn" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen((o) => !o)}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">F03</span>
            <span className="brand-text"><strong>F03 – Form 03 Company Name Change</strong><small>Corporate Legal Division</small></span>
          </Link>
          <h1 className="page-title">{title}</h1>
          <Link to="/new" className="btn btn-gold btn-sm right"><FilePlus2 size={16} aria-hidden="true" /> New F03 Filing</Link>
        </div>
      </header>

      <div className="portal">
        <aside id="sidebar" className={`sidebar side-flex ${open ? 'open' : ''}`} aria-label="Main navigation">
          <div className="side-title">F03 Staff Dashboard</div>
          <nav className="side-nav">
            {sections.map(([label, links]) => (
              <div key={label}>
                <div className="label">{label}</div>
                {links.map(({ to, label: text, icon: Icon, end, n }) => (
                  <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                    <span className="side-label"><Icon size={17} aria-hidden="true" />{text}</span>
                    {n > 0 && <span className="pill">{n}</span>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="side-bottom">
            <div className="label">Working As</div>
            <div className="field side-select">
              <label htmlFor="working-as" className="sr-only">Working as</label>
              <select id="working-as" value={current ? current.id : ''} onChange={onWorkingAs} disabled={active.length === 0}>
                {active.length === 0 ? <option value="">— Add Staff First —</option> : <option value="">— Select staff —</option>}
                {active.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
              </select>
              <small>{current ? <>Acting as <strong>{current.fullName}</strong></> : 'Nobody selected'}</small>
            </div>
            <div className="label">My Profile</div>
            <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : '')}>
              <span className="side-label"><UserCircle size={17} aria-hidden="true" />{current ? current.fullName : 'View / edit profile'}</span>
            </NavLink>
          </div>
        </aside>

        <main className="main" id="main">
          {!isFirebaseConfigured && (
            <div className="notice" role="alert"><AlertTriangle size={16} className="inline-icon" aria-hidden="true" /> {NOT_CONFIGURED_MESSAGE}</div>
          )}
          {usingEmulator && <div className="notice">Using the local Firestore emulator – data is temporary.</div>}
          {needsStaff && (
            <div className="notice" role="alert">
              <ShieldCheck size={16} className="inline-icon" aria-hidden="true" />{' '}
              {selectedInactive
                ? 'The staff member you were working as is now inactive. Select another staff member under Working As.'
                : staff.length === 0
                  ? <>No staff exist yet. <Link to="/staff">Add the first staff member</Link>, then select them under Working As.</>
                  : 'Select who you are working as (bottom of the sidebar) before saving, deleting or changing anything.'}
              {' '}<small>Working As records who did something; it does not verify identity.</small>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </>
  );
}

