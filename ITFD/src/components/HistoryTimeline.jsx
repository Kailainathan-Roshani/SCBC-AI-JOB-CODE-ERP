import React from 'react';
import { ArrowRight, Clock, User } from 'lucide-react';
import { formatDateTime, getSafeActorLabel } from '../utils/formatters';
import { ApplicationStatusBadge } from './StatusBadge';

export default function HistoryTimeline({
  activities = [],
  loading = false,
  error = null,
}) {
  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border spinner-border-sm text-warning me-2" />
        <span className="small itfd-text-secondary">
          Loading activity timeline...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="itfd-notice itfd-notice-red" role="alert">
        <span>{error}</span>
      </div>
    );
  }

  if (!activities.length) {
    return (
      <div className="itfd-panel p-3 text-center itfd-text-secondary small">
        No activity history recorded for this scope yet.
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-2">
      {activities.map((entry) => (
        <div
          key={entry.id}
          className="itfd-panel p-3 d-flex flex-column gap-1"
        >
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="fw-bold text-warning small">{entry.action}</span>
              {entry.referenceNumber && (
                <span className="itfd-mono small text-info">
                  {entry.referenceNumber}
                </span>
              )}
            </div>
            <span className="itfd-text-secondary small d-inline-flex align-items-center gap-1">
              <Clock size={12} />
              {formatDateTime(entry.timestamp)}
            </span>
          </div>

          {(entry.previousStatus || entry.newStatus) && (
            <div className="d-flex align-items-center gap-2 flex-wrap my-1">
              {entry.previousStatus && (
                <ApplicationStatusBadge status={entry.previousStatus} />
              )}
              {entry.previousStatus && entry.newStatus && (
                <ArrowRight size={14} className="itfd-text-secondary" />
              )}
              {entry.newStatus && (
                <ApplicationStatusBadge status={entry.newStatus} />
              )}
            </div>
          )}

          {entry.remarks && (
            <div className="small text-light">{entry.remarks}</div>
          )}

          <div className="itfd-text-secondary small d-flex align-items-center gap-1 mt-1">
            <User size={12} />
            <span>
              Actor: {getSafeActorLabel(entry.actorName || entry.actorUid)}
            </span>
            {entry.actorRole && (
              <span className="text-uppercase opacity-75">
                ({entry.actorRole})
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
