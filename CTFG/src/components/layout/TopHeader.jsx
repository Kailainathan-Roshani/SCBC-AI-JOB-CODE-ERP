import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/formatters';
import { updateRecord, fetchCollectionOnce } from '../../services/firebase/firestoreHelpers';
import { COLLECTIONS } from '../../services/firebase/collections';
import { ALL_NAV_ITEMS } from './navigationConfig';

export default function TopHeader({ onToggleMobileSidebar }) {
  const navigate = useNavigate();
  const { authState, notifications, unreadCount } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [cachedRecords, setCachedRecords] = useState([]);
  const [searchLoaded, setSearchLoaded] = useState(false);

  const notifRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const loadSearchIndex = async () => {
    if (searchLoaded || !authState.authenticated) return;
    setSearchLoaded(true);
    try {
      const [custs, apps, guas, emps] = await Promise.all([
        fetchCollectionOnce(COLLECTIONS.CUSTOMERS).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.APPLICATIONS).catch(() => []),
        fetchCollectionOnce(COLLECTIONS.GUARANTEES).catch(() => []),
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

  const handleNotificationClick = (item) => {
    setNotifOpen(false);
    if (!item.isRead) {
      updateRecord(COLLECTIONS.NOTIFICATIONS, item.id, { isRead: true }).catch(() => {});
    }
    const relatedPath = item.relatedModule ? `/${item.relatedModule}` : '';
    const destination = ALL_NAV_ITEMS.some((navItem) => navItem.path === relatedPath)
      ? relatedPath
      : '/notifications';
    navigate(destination);
  };

  return (
    <header className="ctfg-workspace-header">
      <div className="ctfg-header-right">
        <button
          type="button"
          className="ctfg-mobile-menu-link"
          onClick={onToggleMobileSidebar}
          aria-label="Open navigation menu"
        >
          Menu
        </button>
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

        {/* Notification Bell */}
        <div className="ctfg-popover-wrap" ref={notifRef}>
          <button
            type="button"
            className="ctfg-icon-btn"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((p) => !p);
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

      </div>
    </header>
  );
}
