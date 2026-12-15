import { History } from 'lucide-react';
import { formatDateTime } from '../utils/dateUtils.js';
import { formatActorLabel } from '../utils/formatters.js';
import StatusBadge from './StatusBadge.jsx';

export default function HistoryTimeline({ entries = [], warnings = [], loading = false }) {
  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <History size={18} className="text-info" />
          <h6 className="mb-0 fw-semibold">Immutable History & Activity Log</h6>
        </div>
        <span className="small text-muted">{entries.length} event(s)</span>
      </div>

      <div className="scbc-panel-body">
        {warnings.length > 0 && (
          <div className="scbc-alert-warning p-2 px-3 mb-3 small">
            {warnings.map((w, idx) => (
              <div key={idx}>{w}</div>
            ))}
          </div>
        )}

        {loading ? (
          <div className="text-muted small py-3">Loading audit history...</div>
        ) : entries.length === 0 ? (
          <div className="text-muted small py-2">
            No history records recorded yet for this application.
          </div>
        ) : (
          <div className="scbc-timeline">
            {entries.map((entry) => (
              <div key={`${entry.source}_${entry.id}`} className="scbc-timeline-item">
                <span className="scbc-timeline-dot" />
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="fw-semibold">{entry.summary || entry.action}</div>
                  <div className="small text-muted">
                    {formatDateTime(entry.createdAt)}
                  </div>
                </div>

                {(entry.fromStatus || entry.toStatus) && (
                  <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                    {entry.fromStatus && <StatusBadge status={entry.fromStatus} />}
                    {entry.fromStatus && entry.toStatus && (
                      <span className="small text-muted">→</span>
                    )}
                    {entry.toStatus && <StatusBadge status={entry.toStatus} />}
                  </div>
                )}

                {entry.remarks && (
                  <div
                    className="mt-2 p-2 rounded small"
                    style={{
                      backgroundColor: 'rgba(11, 15, 25, 0.7)',
                      border: '1px solid rgba(148, 163, 184, 0.18)',
                    }}
                  >
                    <strong>Remarks:</strong> {entry.remarks}
                  </div>
                )}

                <div className="small text-muted mt-1">
                  Actor: {formatActorLabel(entry.actor)} · Source:{' '}
                  <code>{entry.source}</code>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
