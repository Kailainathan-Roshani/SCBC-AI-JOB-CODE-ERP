import { formatDateTime } from '../utils/format.js';
import { StatusBadge } from './StatusBadge.jsx';

export default function ActivityTimeline({ activity = [] }) {
  if (!activity.length) {
    return <p className="text-muted mb-0">No activity recorded yet.</p>;
  }

  return (
    <ul className="list-group list-group-flush">
      {activity.map((entry) => (
        <li className="list-group-item px-0" key={entry.id}>
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-1">
            <div>
              <span className="badge bg-dark border me-2">{entry.action}</span>
              {entry.fromStatus && (
                <>
                  <StatusBadge status={entry.fromStatus} />
                  <span className="mx-1 text-muted">-&gt;</span>
                </>
              )}
              <StatusBadge status={entry.toStatus} />
              <div className="text-muted small mt-1">
                {entry.performedByName || entry.performedBy} ({entry.performedByRole})
              </div>
            </div>
            <small className="text-muted">{formatDateTime(entry.timestamp)}</small>
          </div>
          {entry.remarks && <div className="small mt-1">{entry.remarks}</div>}
        </li>
      ))}
    </ul>
  );
}
