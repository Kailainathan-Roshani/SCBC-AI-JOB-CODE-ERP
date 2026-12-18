import { formatDateTime } from '../utils/dateUtils.js';
import { formatActorLabel } from '../utils/formatters.js';

export default function ActivityTimeline({ entries = [], loading = false, emptyMessage = 'No activity recorded yet.' }) {
  if (loading) {
    return <div className="small text-secondary py-2">Loading activity history...</div>;
  }

  if (!entries.length) {
    return <div className="small text-secondary py-2">{emptyMessage}</div>;
  }

  return (
    <div className="scbc-timeline">
      {entries.map((entry) => {
        const actorRole = entry.actorRole || entry.byRole;
        const actorName = formatActorLabel(entry.actorName || entry.byName, actorRole);
        const fromStatus = entry.previousStatus ?? entry.from;
        const toStatus = entry.newStatus ?? entry.to;
        const when = entry.timestamp || entry.at;

        return (
          <div key={entry.id} className="scbc-timeline-item">
            <span className="scbc-timeline-dot" aria-hidden="true" />
            <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2">
              <span className="fw-semibold text-white small">{entry.action || 'Status Updated'}</span>
              <span className="text-secondary" style={{ fontSize: '0.75rem' }}>
                {formatDateTime(when)}
              </span>
            </div>

            {(fromStatus || toStatus) && (
              <div className="text-secondary mt-1" style={{ fontSize: '0.78rem' }}>
                {fromStatus ? `${fromStatus} → ${toStatus || fromStatus}` : `Status: ${toStatus}`}
              </div>
            )}

            {entry.remarks && (
              <div className="small text-light mt-1 opacity-75">{entry.remarks}</div>
            )}

            <div className="text-secondary mt-1" style={{ fontSize: '0.73rem' }}>
              By {actorName}
              {actorRole ? ` (${actorRole === 'admin' ? 'Admin' : 'Staff'})` : ''}
            </div>
          </div>
        );
      })}
    </div>
  );
}
