import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { markNotificationRead, markAllNotificationsRead } from '../services/firestoreService';
import { formatDateTime } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const TYPE_ICONS = {
  FILING_SUBMITTED: 'bi-check2-circle text-success',
  INCOMPLETE_FILING: 'bi-exclamation-triangle text-warning',
  STATUS_CHANGE: 'bi-arrow-repeat text-info',
  MISSING_DOCUMENTS: 'bi-file-earmark-x text-danger',
  DEFAULT: 'bi-bell text-warning',
};

export default function NotificationsPage() {
  const { notifications, refreshAll, showFlash, loadingGlobal } = useITFA();
  const [filter, setFilter] = useState('ALL'); // ALL | UNREAD | READ
  const [markingAll, setMarkingAll] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'UNREAD') return notifications.filter((n) => !n.isRead);
    if (filter === 'READ') return notifications.filter((n) => n.isRead);
    return notifications;
  }, [notifications, filter]);

  const unreadIds = useMemo(() => notifications.filter((n) => !n.isRead).map((n) => n.id), [notifications]);

  const handleMarkRead = async (id, currentlyRead) => {
    try {
      await markNotificationRead(id, !currentlyRead);
      await refreshAll();
    } catch (err) {
      showFlash(err.message || 'Failed to update notification.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadIds.length === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(unreadIds);
      await refreshAll();
      showFlash('All notifications marked as read.', 'success');
    } catch (err) {
      showFlash(err.message || 'Failed to mark all as read.', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">RECORDS</div>
          <h1 className="mb-1">Notifications</h1>
          <p className="mb-0">{unreadIds.length} unread notification(s)</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <div className="d-flex gap-1">
            {['ALL', 'UNREAD', 'READ'].map((f) => (
              <button key={f} type="button"
                className={`btn-itfa btn-sm-itfa${filter === f ? ' btn-gold' : ''}`}
                onClick={() => setFilter(f)}>
                {f === 'ALL' ? 'All' : f === 'UNREAD' ? 'Unread' : 'Read'}
              </button>
            ))}
          </div>
          {unreadIds.length > 0 && (
            <button className="btn-itfa btn-sm-itfa btn-green" onClick={handleMarkAllRead} disabled={markingAll}>
              {markingAll ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-check2-all" />} Mark All Read
            </button>
          )}
          <button className="btn-itfa btn-sm-itfa" onClick={refreshAll} disabled={loadingGlobal}>
            <i className="bi bi-arrow-clockwise" />
          </button>
        </div>
      </div>

      {loadingGlobal ? <LoadingSpinner text="Loading notifications…" /> :
        filtered.length === 0 ? (
          <EmptyState
            icon="bi-bell-slash"
            title="No notifications"
            description={filter === 'UNREAD' ? 'No unread notifications.' : 'No notifications found.'}
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {filtered.map((n) => (
              <div key={n.id} className={`glass d-flex gap-3 align-items-start${n.isRead ? ' opacity-75' : ''}`}
                style={{ borderColor: n.isRead ? 'var(--line)' : 'rgba(234,179,8,.35)' }}>
                <div style={{ fontSize: '1.4rem', marginTop: '0.1rem' }}>
                  <i className={`bi ${TYPE_ICONS[n.type] || TYPE_ICONS.DEFAULT}`} />
                </div>
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                    <div>
                      <div className="fw-semibold">{n.title}</div>
                      <div className="small muted mt-1">{n.message}</div>
                    </div>
                    <div className="d-flex gap-2 align-items-center flex-shrink-0">
                      {!n.isRead && <span className="pill">NEW</span>}
                      <span className="small muted">{formatDateTime(n.createdAt)}</span>
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-2 flex-wrap align-items-center">
                    {n.filingId && (
                      <Link to={`/filings/${n.filingId}`} className="btn-itfa btn-sm-itfa btn-cyan">
                        <i className="bi bi-folder2-open" /> View Filing
                      </Link>
                    )}
                    {n.clientId && (
                      <Link to={`/taxpayers/${n.clientId}`} className="btn-itfa btn-sm-itfa">
                        <i className="bi bi-person" /> View Taxpayer
                      </Link>
                    )}
                    <button type="button" className="btn-itfa btn-sm-itfa" onClick={() => handleMarkRead(n.id, n.isRead)}>
                      {n.isRead ? 'Mark Unread' : 'Mark Read'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}
