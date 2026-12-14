import { useState, useMemo } from 'react';
import { Bell, Check, CheckCheck, Trash2, RefreshCw } from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  syncOperationalReminders,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { ConfirmModal } from '../../components/modals/Modal';

export function NotificationsPage() {
  const { settings, showFlash } = useSystemSettings();
  const { data: notifications, loading, error } = useRealtimeCollection(COLLECTIONS.NOTIFICATIONS, {
    maxResults: 120,
  });
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);
  const { data: approvals } = useRealtimeCollection(COLLECTIONS.RESOLUTION_APPROVALS);
  const { data: actionItems } = useRealtimeCollection(COLLECTIONS.ACTION_ITEMS);
  const { data: appointedCompanies } = useRealtimeCollection(COLLECTIONS.APPOINTED_COMPANIES);

  const [filter, setFilter] = useState('all');
  const [syncing, setSyncing] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const visible = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.isRead);
    return notifications;
  }, [notifications, filter]);

  const handleSyncReminders = async () => {
    setSyncing(true);
    try {
      const count = await syncOperationalReminders({
        meetings,
        approvals,
        actionItems,
        appointedCompanies,
        existingNotifications: notifications,
        reminderDays: Number(settings.upcomingMeetingReminderDays) || 7,
      });
      showFlash(
        'info',
        count > 0
          ? `Generated ${count} new operational reminder(s).`
          : 'All operational reminders are already up to date.'
      );
    } catch (err) {
      showFlash('error', err?.message || 'Unable to sync reminders.');
    } finally {
      setSyncing(false);
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllNotifications(notifications);
      showFlash('success', 'All notifications cleared.');
      setClearConfirmOpen(false);
    } catch (err) {
      showFlash('error', err?.message || 'Unable to clear notifications.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notifications &amp; Reminders</h1>
          <p>Upcoming meetings, pending approvals, overdue actions, deadlines, and recent alerts.</p>
        </div>

        <div className="row">
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleSyncReminders}
            disabled={syncing}
          >
            <RefreshCw size={14} /> {syncing ? 'Checking...' : 'Check Reminders'}
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => markAllNotificationsAsRead(notifications)}
            >
              <CheckCheck size={14} /> Mark All Read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setClearConfirmOpen(true)}
            >
              <Trash2 size={14} /> Clear All
            </button>
          )}
        </div>
      </div>

      <FirebaseNotice error={error} />

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${filter === 'unread' ? 'active' : ''}`}
          onClick={() => setFilter('unread')}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading ? (
        <div className="glass loading-state">
          <div className="spinner" />
          <p>Loading notifications...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="glass empty-state">
          <Bell size={34} className="gold-text" style={{ margin: '0 auto 0.65rem' }} />
          <h3>No notifications to display</h3>
          <p>Click "Check Reminders" or perform actions across modules to generate alerts.</p>
        </div>
      ) : (
        <div className="list-stack">
          {visible.map((item) => (
            <div
              key={item.id}
              className="glass"
              style={{
                padding: '1rem 1.25rem',
                borderColor: item.isRead ? 'var(--line)' : 'rgba(234, 179, 8, 0.5)',
              }}
            >
              <div className="row between">
                <div>
                  <div className="row" style={{ gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span className="badge gold">{item.category || 'Notification'}</span>
                    <StatusBadge status={item.isRead ? 'Completed' : 'Pending'} />
                    <small>{formatDateTime(item.createdAt)}</small>
                  </div>
                  <strong style={{ fontSize: '0.96rem' }}>{item.title}</strong>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem' }}>{item.message}</p>
                </div>

                <div className="row" style={{ gap: '0.4rem' }}>
                  {!item.isRead && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => markNotificationAsRead(item.id)}
                      title="Mark as Read"
                    >
                      <Check size={14} /> Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => deleteNotification(item.id)}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearAll}
        confirmLabel="Clear All"
        title="Clear All Notifications"
        message="Remove all notification records from Firestore?"
      />
    </div>
  );
}
