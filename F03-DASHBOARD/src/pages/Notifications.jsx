import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { clearNotifications, markAllRead, markRead } from '../services/settingsService';
import { fmtDateTime } from '../utils/format';
import { ConfirmDialog, EmptyState, ErrorState, Spinner } from '../components/ui';

export default function Notifications() {
  const { notifications, unread, loading, error } = useApplications();
  const [filter, setFilter] = useState('all');
  const [confirm, setConfirm] = useState(null); // {ids, label}
  const [busy, setBusy] = useState(false);
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;

  const list = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;
  const act = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); } catch (err) { toast.error(err.message); } };

  async function doClear() {
    setBusy(true);
    await act(() => clearNotifications(confirm.ids), `Cleared ${confirm.ids.length} notification${confirm.ids.length === 1 ? '' : 's'}.`);
    setBusy(false); setConfirm(null);
  }

  return (
    <div className="stack">
      <p className="muted">In-app notifications only – no email, SMS or push messages. They are shared by everyone using this install, so “read” means read by anyone.</p>
      <section className="glass">
        <div className="row between toolbar-actions">
          <div className="row">
            <button type="button" className={`btn btn-sm ${filter === 'all' ? 'btn-gold' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All ({notifications.length})</button>
            <button type="button" className={`btn btn-sm ${filter === 'unread' ? 'btn-gold' : ''}`} aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>Unread ({unread})</button>
          </div>
          <div className="row">
            <button type="button" className="btn btn-sm" disabled={!unread} onClick={() => act(() => markAllRead(notifications), 'All notifications marked as read.')}><CheckCheck size={14} aria-hidden="true" /> Mark All as Read</button>
            <button type="button" className="btn btn-sm btn-danger" disabled={!notifications.some((n) => n.read)} onClick={() => setConfirm({ ids: notifications.filter((n) => n.read).map((n) => n.id), label: 'all read notifications' })}><Trash2 size={14} aria-hidden="true" /> Clear Read</button>
          </div>
        </div>
        {list.length === 0 ? <EmptyState title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}>New applications, status changes and new staff will appear here.</EmptyState> : (
          <ul className="notif-list">
            {list.map((n) => (
              <li key={n.id} className={n.read ? 'read' : 'unread'}>
                <Bell size={18} aria-hidden="true" />
                <div className="notif-body">
                  <strong>{n.title}</strong>{!n.read && <span className="badge gold">New</span>}
                  <div>{n.message}</div>
                  <small>{fmtDateTime(n.createdAt)}{n.createdBy?.name ? ` · ${n.createdBy.name}` : ''}{n.applicationId && <> · <Link to={`/applications/${n.applicationId}`}>Open application</Link></>}</small>
                </div>
                <div className="row">
                  {!n.read && <button type="button" className="btn btn-sm" onClick={() => act(() => markRead(n.id))}><Check size={14} aria-hidden="true" /> Mark as Read</button>}
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirm({ ids: [n.id], label: `“${n.title}”` })} aria-label={`Clear notification ${n.title}`}><Trash2 size={14} aria-hidden="true" /> Clear</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {confirm && <ConfirmDialog title="Clear notifications" message={`Clear ${confirm.label}? This cannot be undone.`} confirmLabel="Clear" danger busy={busy} onCancel={() => setConfirm(null)} onConfirm={doClear} />}
    </div>
  );
}
