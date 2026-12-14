import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Settings,
  Menu,
  ChevronDown,
  ChevronRight,
  Check,
  Search,
  PanelLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/formatters';
import { updateRecord, fetchCollectionOnce } from '../../services/firebase/firestoreHelpers';
import { COLLECTIONS } from '../../services/firebase/collections';
import { ALL_NAV_ITEMS, getRouteMeta } from './navigationConfig';

export default function TopHeader({ onToggleSidebar, onToggleMobileSidebar }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    authState,
    notifications,
    unreadCount,
    users,
    activeOperator,
    selectOperator,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [cachedRecords, setCachedRecords] = useState([]);
  const [searchLoaded, setSearchLoaded] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const routeMeta = useMemo(() => getRouteMeta(pathname), [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const loadSearchIndex = async () => {
    if (searchLoaded || !authState.authenticated) return;
    setSearchLoaded(true);
    try {
      const [custs, apps, guas, pays, emps] = await Promise.all([
        fetchCollectionOnce(COLLECTIONS.CUSTOMERS).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.APPLICATIONS).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.GUARANTEES).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.PAYMENTS).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.EMPLOYEES).catch(() => []),
      ]);
      const indexed = [
        ...custs.map((c) => ({
          id: `c-${c.id}`,
          title: c.fullName || c.customerCode,
          subtitle: `Customer • ${c.customerCode || ''} • ${c.nicOrRegNo || ''}`,
          path: '/customers',
        })),
        ...apps.map((a) => ({
          id: `a-${a.id}`,
          title: `${a.applicationNo || ''} — ${a.customerName || ''}`,
          subtitle: `Application • ${a.guaranteeType || ''} • ${a.status || ''}`,
          path: '/applications',
        })),
        ...guas.map((g) => ({
          id: `g-${g.id}`,
          title: `${g.guaranteeNo || ''} — ${g.customerName || ''}`,
          subtitle: `Guarantee • ${g.status || ''}`,
          path: '/guarantees',
        })),
        ...pays.map((p) => ({
          id: `p-${p.id}`,
          title: `${p.referenceNo || ''} — ${p.customerName || ''}`,
          subtitle: `Payment • ${p.method || ''} • ${p.status || ''}`,
          path: '/payments',
        })),
        ...emps.map((e) => ({
          id: `e-${e.id}`,
          title: `${e.fullName || ''} (${e.employeeCode || ''})`,
          subtitle: `Employee • ${e.department || ''}`,
          path: '/employees',
        })),
      ];
      setCachedRecords(indexed);
    } catch {
      // Allow search of modules even if Firestore index fetch fails
    }
  };

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return { modules: [], records: [] };
    const modules = ALL_NAV_ITEMS.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.pageTitle.toLowerCase().includes(q) ||
        m.groupTitle.toLowerCase().includes(q)
    ).slice(0, 5);
    const records = cachedRecords
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 6);
    return { modules, records };
  }, [searchTerm, cachedRecords]);

  const initials = (activeOperator?.fullName || 'CT')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeUsers = users.filter((u) => u.status === 'Active');

  const handleNotificationClick = (item) => {
    setNotifOpen(false);
    if (!item.isRead) {
      updateRecord(COLLECTIONS.NOTIFICATIONS, item.id, { isRead: true }).catch(() => {});
    }
    navigate(item.relatedModule ? `/${item.relatedModule}` : '/notifications');
  };

  return (
    <header className="ctfg-workspace-header">
      <div className="ctfg-header-left">
        {/* Desktop / Tablet Sidebar Collapse Toggle */}
        <button
          type="button"
          className="ctfg-icon-btn"
          aria-label="Toggle sidebar"
          title="Collapse / Expand Sidebar"
          onClick={() => {
            if (window.innerWidth <= 960) {
              onToggleMobileSidebar();
            } else {
              onToggleSidebar();
            }
          }}
        >
          <span style={{ display: 'inline-flex' }}>
            {typeof window !== 'undefined' && window.innerWidth <= 960 ? (
              <Menu size={18} />
            ) : (
              <PanelLeft size={18} />
            )}
          </span>
        </button>

        <div className="ctfg-header-title-wrap">
          <div className="ctfg-breadcrumbs" style={{ marginBottom: 2 }}>
            <span>CTFG System</span>
            <ChevronRight size={12} style={{ opacity: 0.5 }} />
            <span>{routeMeta.groupTitle}</span>
            <ChevronRight size={12} style={{ opacity: 0.5 }} />
            <span className="current">{routeMeta.label}</span>
          </div>
          <h2 className="ctfg-header-page-title">{routeMeta.pageTitle}</h2>
        </div>
      </div>

      <div className="ctfg-header-right">
        {/* Global Search */}
        <div className="ctfg-global-search-wrap" ref={searchRef}>
          <Search size={14} className="ctfg-search-icon" />
          <input
            type="text"
            className="input ctfg-global-search-input"
            placeholder="Global search modules & records..."
            value={searchTerm}
            onFocus={() => {
              setSearchOpen(true);
              loadSearchIndex();
            }}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSearchOpen(true);
            }}
          />
          {searchOpen && searchTerm.trim().length > 0 && (
            <div className="ctfg-global-search-results">
              {searchResults.modules.length === 0 && searchResults.records.length === 0 ? (
                <div style={{ padding: '0.85rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.8rem' }}>
                  No matching modules or Firestore records.
                </div>
              ) : (
                <>
                  {searchResults.modules.map((m) => {
                    const Icon = m.icon;
                    return (
                      <div
                        key={m.path}
                        className="ctfg-popover-item"
                        onClick={() => {
                          navigate(m.path);
                          setSearchOpen(false);
                          setSearchTerm('');
                        }}
                      >
                        <div className="row" style={{ gap: 8 }}>
                          <Icon size={14} color="#EAB308" />
                          <strong style={{ fontSize: '0.82rem' }}>{m.label}</strong>
                          <span className="badge gold" style={{ marginLeft: 'auto' }}>Module</span>
                        </div>
                        <small>{m.groupTitle}</small>
                      </div>
                    );
                  })}
                  {searchResults.records.map((r) => (
                    <div
                      key={r.id}
                      className="ctfg-popover-item"
                      onClick={() => {
                        navigate(r.path);
                        setSearchOpen(false);
                        setSearchTerm('');
                      }}
                    >
                      <strong style={{ fontSize: '0.82rem', display: 'block' }}>{r.title}</strong>
                      <small>{r.subtitle}</small>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        <span
          className={`badge ${authState.authenticated ? 'ok' : 'warn'}`}
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/settings')}
          title="Firebase Connection Status"
        >
          {authState.authenticated ? 'Firebase Connected' : 'Firebase Setup'}
        </span>

        {/* Notification Bell */}
        <div className="ctfg-popover-wrap" ref={notifRef}>
          <button
            type="button"
            className="ctfg-icon-btn"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="ctfg-badge-count">{unreadCount > 99 ? '99+' : unreadCount}</span>
            )}
          </button>

          {notifOpen && (
            <div className="ctfg-popover">
              <div className="ctfg-popover-head">
                <span>Notifications</span>
                <span className="badge cyan">{unreadCount} Unread</span>
              </div>
              <div className="ctfg-popover-body">
                {notifications.length === 0 ? (
                  <div style={{ padding: '1.2rem', textAlign: 'center', color: 'var(--muted)' }}>
                    No notifications recorded yet.
                  </div>
                ) : (
                  notifications.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className={`ctfg-popover-item ${!item.isRead ? 'unread' : ''}`}
                      onClick={() => handleNotificationClick(item)}
                    >
                      <div className="row between" style={{ gap: 6 }}>
                        <strong style={{ fontSize: '0.8rem' }}>{item.title}</strong>
                        <span className="badge gold">{item.type}</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 3 }}>
                        {item.message}
                      </div>
                      <small className="mono">{formatDateTime(item.createdAt)}</small>
                    </div>
                  ))
                )}
              </div>
              <div className="ctfg-popover-foot">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/notifications');
                  }}
                >
                  Open Notification Center
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Settings Shortcut */}
        <button
          type="button"
          className="ctfg-icon-btn"
          aria-label="Settings"
          title="System Settings"
          onClick={() => navigate('/settings')}
        >
          <Settings size={17} />
        </button>

        {/* User / Active Operator Profile */}
        <div className="ctfg-popover-wrap" ref={profileRef}>
          <button
            type="button"
            className="ctfg-profile-btn"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
          >
            <div className="ctfg-avatar">{initials}</div>
            <div className="brand-text" style={{ textAlign: 'left' }}>
              <strong style={{ fontSize: '0.78rem' }}>{activeOperator.fullName}</strong>
              <small style={{ fontSize: '0.62rem', color: 'var(--gold)' }}>
                {activeOperator.role}
              </small>
            </div>
            <ChevronDown size={14} color="#94A3B8" />
          </button>

          {profileOpen && (
            <div className="ctfg-popover">
              <div className="ctfg-popover-head">
                <span>Active Operator Profile</span>
              </div>
              <div className="ctfg-popover-body">
                {activeUsers.length === 0 ? (
                  <div style={{ padding: '0.75rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                    Operating as <strong>Operations Console (Admin)</strong>. Create operator
                    profiles in <strong>Users & Roles</strong> to switch roles.
                  </div>
                ) : (
                  activeUsers.map((usr) => (
                    <div
                      key={usr.id}
                      className={`ctfg-popover-item ${usr.id === activeOperator.id ? 'unread' : ''}`}
                      onClick={() => {
                        selectOperator(usr.id);
                        setProfileOpen(false);
                      }}
                    >
                      <div className="row between">
                        <strong style={{ fontSize: '0.82rem' }}>{usr.fullName}</strong>
                        {usr.id === activeOperator.id && <Check size={14} color="#10B981" />}
                      </div>
                      <small style={{ color: 'var(--gold)' }}>{usr.role}</small>
                    </div>
                  ))
                )}
              </div>
              <div className="ctfg-popover-foot">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/users');
                  }}
                >
                  Manage Users & Roles
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
