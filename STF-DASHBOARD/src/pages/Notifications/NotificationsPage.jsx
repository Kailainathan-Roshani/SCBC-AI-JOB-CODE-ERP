import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, CheckCircle2, ExternalLink, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/formatters';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';

export default function NotificationsPage() {
  const { notifications, unreadNotificationsCount, addFlash } = useApp();
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const displayed = notifications.filter((n) => (filter === 'unread' ? !n.read : true));

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Operational Alerts</span>
          <h1>Notifications ({unreadNotificationsCount} Unread)</h1>
          <p style={{ marginBottom: 0 }}>
            Real-time log of filing creations, submissions, document uploads, and payment updates.
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
          >
            {filter === 'all' ? 'Show Unread Only' : 'Show All'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-gold"
            disabled={unreadNotificationsCount === 0}
            onClick={async () => {
              await markAllNotificationsRead(notifications);
              addFlash('All notifications marked as read.', 'success');
            }}
          >
            <CheckCheck size={14} /> Mark All as Read
          </button>
        </div>
      </div>

      <div className="glass">
        {displayed.length === 0 ? (
          <div className="empty-state">
            <Bell size={34} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
            <h3>No Notifications</h3>
            <p>Filing, document, and payment notifications will appear here automatically.</p>
          </div>
        ) : (
          <div className="grid" style={{ gap: '.75rem' }}>
            {displayed.map((n) => (
              <div
                key={n.id}
                className="row between"
                style={{
                  padding: '.9rem 1rem',
                  borderRadius: 14,
                  border: `1px solid ${n.read ? 'var(--line)' : 'rgba(234,179,8,.45)'}`,
                  background: n.read ? 'rgba(15, 23, 42, .4)' : 'rgba(234, 179, 8, .06)',
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <div className="row" style={{ gap: '.5rem', marginBottom: '.2rem' }}>
                    <strong>{n.title}</strong>
                    {!n.read && <span className="badge gold">Unread</span>}
                  </div>
                  <div style={{ fontSize: '.9rem', color: 'var(--text)' }}>{n.message}</div>
                  <small>
                    {formatDateTime(n.createdAt)} {n.staffName ? `• By ${n.staffName}` : ''}
                  </small>
                </div>

                <div className="row" style={{ gap: '.45rem' }}>
                  {n.relatedFilingId && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => navigate(`/filings/edit/${n.relatedFilingId}`)}
                    >
                      <ExternalLink size={13} /> Open Filing
                    </button>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      className="btn btn-sm btn-green"
                      onClick={() => markNotificationRead(n.id, true)}
                    >
                      <CheckCircle2 size={13} /> Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={async () => {
                      await deleteNotification(n.id);
                      addFlash('Notification removed.', 'info');
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
