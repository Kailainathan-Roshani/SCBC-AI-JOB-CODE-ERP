import React from 'react';
import { formatDateTime } from '../utils/format';

export default function ActivityTimeline({ entries = [], emptyMessage = 'No activity recorded yet.' }) {
  if (!entries.length) {
    return (
      <div className="small py-3 text-center" style={{ color: '#9fb2cc' }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="ctr-timeline">
      {entries.map((entry) => (
        <div key={entry.id} className="ctr-timeline-item">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="fw-semibold text-white" style={{ fontSize: '0.9rem' }}>
              {entry.summary}
            </span>
            <span className="small" style={{ color: '#9fb2cc', fontSize: '0.76rem' }}>
              {formatDateTime(entry.createdAt)}
            </span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
            <span
              className="badge rounded-pill"
              style={{
                background: 'rgba(212, 175, 55, 0.14)',
                color: '#e8c65a',
                fontSize: '0.7rem',
              }}
            >
              {entry.actorRole ? String(entry.actorRole).toUpperCase() : 'SYSTEM'}
            </span>
            {entry.fromStatus && entry.toStatus && entry.fromStatus !== entry.toStatus ? (
              <span className="small" style={{ color: '#9fb2cc', fontSize: '0.76rem' }}>
                {entry.fromStatus} &rarr; {entry.toStatus}
              </span>
            ) : null}
            {entry.notes ? (
              <span className="small fst-italic" style={{ color: '#cbd5e1', fontSize: '0.78rem' }}>
                &ldquo;{entry.notes}&rdquo;
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
