import React from 'react';
import { History, Activity } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

export default function HistoryTimeline({
  reviewHistory = [],
  activityItems = [],
}) {
  const reversedHistory = [...reviewHistory].reverse();

  return (
    <div className="row g-3">
      <div className="col-lg-6">
        <div className="scbc-panel h-100">
          <div className="scbc-panel-header">
            <div className="d-flex align-items-center gap-2">
              <History size={17} className="text-scbc-gold" />
              <h3 className="h6 mb-0 fw-bold">Immutable Review History</h3>
            </div>
            <span className="small text-scbc-muted">
              {reversedHistory.length} entries
            </span>
          </div>
          <div className="scbc-panel-body">
            {reversedHistory.length === 0 ? (
              <div className="small text-scbc-muted">
                No review history entries recorded yet.
              </div>
            ) : (
              <div className="scbc-timeline">
                {reversedHistory.map((item, idx) => (
                  <div key={item.id || idx} className="scbc-timeline-item">
                    <span className="scbc-timeline-dot" />
                    <div className="small fw-semibold">
                      {item.action?.replace(/_/g, ' ') || 'STATUS UPDATE'}
                      {item.toStatus && (
                        <span className="text-scbc-cyan">
                          {' '}
                          · {item.fromStatus ? `${item.fromStatus} → ` : ''}
                          {item.toStatus}
                        </span>
                      )}
                    </div>
                    {item.remarks && (
                      <div className="small text-light mt-1">{item.remarks}</div>
                    )}
                    <div className="small text-scbc-muted mt-1">
                      {item.actor?.displayName || 'System'} ·{' '}
                      {formatDateTime(item.timestamp)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="col-lg-6">
        <div className="scbc-panel h-100">
          <div className="scbc-panel-header">
            <div className="d-flex align-items-center gap-2">
              <Activity size={17} className="text-scbc-cyan" />
              <h3 className="h6 mb-0 fw-bold">Firestore Activity Log</h3>
            </div>
            <span className="small text-scbc-muted">
              {activityItems.length} entries
            </span>
          </div>
          <div className="scbc-panel-body">
            {activityItems.length === 0 ? (
              <div className="small text-scbc-muted">
                No activity events found in <code>itfc_activity</code> for this
                application.
              </div>
            ) : (
              <div className="scbc-timeline">
                {activityItems.map((act) => (
                  <div key={act.id} className="scbc-timeline-item">
                    <span
                      className="scbc-timeline-dot"
                      style={{ backgroundColor: '#10B981' }}
                    />
                    <div className="small fw-semibold">
                      {act.summary || act.action}
                    </div>
                    {act.remarks && (
                      <div className="small text-light mt-1">{act.remarks}</div>
                    )}
                    <div className="small text-scbc-muted mt-1">
                      {act.performedBy?.displayName || 'System'} ·{' '}
                      {formatDateTime(act.createdAt || act.clientTimestamp)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
