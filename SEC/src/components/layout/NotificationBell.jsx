import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';
import './NotificationBell.css';

export function NotificationBell({ notifications = [], onMarkRead, onMarkAllRead }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className="notif-bell" ref={wrapRef}>
      <button
        type="button"
        className="notif-bell__trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle notifications"
        aria-expanded={open}
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notif-bell__badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-bell__dropdown">
          <div className="notif-bell__head">
            <div>
              <strong>Notifications</strong>
              <span>{unreadCount} unread</span>
            </div>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onMarkAllRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-bell__list">
            {notifications.length === 0 ? (
              <p className="notif-bell__empty">No notifications recorded yet.</p>
            ) : (
              notifications.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className={`notif-bell__item ${item.isRead ? '' : 'is-unread'}`}
                >
                  <div className="notif-bell__top">
                    <span className="notif-bell__cat">{item.category || 'Alert'}</span>
                    {!item.isRead && <StatusBadge status="Pending" />}
                  </div>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                  <div className="notif-bell__foot">
                    <span>{formatDateTime(item.createdAt)}</span>
                    {!item.isRead && (
                      <button
                        type="button"
                        className="notif-bell__read"
                        onClick={() => onMarkRead(item.id)}
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="notif-bell__footer">
            <Link to="/notifications" onClick={() => setOpen(false)}>
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
