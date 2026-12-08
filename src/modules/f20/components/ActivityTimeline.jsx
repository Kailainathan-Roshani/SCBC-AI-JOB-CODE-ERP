import { formatDateTime } from '../utils/format.js';
import { StatusBadge } from './StatusBadge.jsx';

export default function ActivityTimeline({ history }) {
  if (!history?.length) return <p className="text-muted mb-0">No activity recorded yet.</p>;
  return (
    <ul className="list-group list-group-flush">
      {[...history].reverse().map((h) => (
        <li className="list-group-item px-0" key={h.id}>
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-1">
            <div>
              <strong className="small me-2">{h.action || 'Status Update'}</strong>
              <StatusBadge status={h.toStatus} />
              <div className="text-muted small mt-1">
                {h.byName || h.by} ({h.byRole})
              </div>
            </div>
            <small className="text-muted">{formatDateTime(h.at)}</small>
          </div>
          {h.comment && <div className="small mt-1">{h.comment}</div>}
        </li>
      ))}
    </ul>
  );
}
