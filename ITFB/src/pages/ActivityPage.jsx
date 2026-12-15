import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Search } from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDateTime } from '../utils/dateUtils.js';
import { formatActorLabel } from '../utils/formatters.js';

export default function ActivityPage({
  metrics,
  activities,
  loading,
  error,
  isPermissionDenied,
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter((item) =>
      [item.referenceNumber, item.action, item.summary, item.remarks]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [activities, search]);

  return (
    <AppLayout
      title="ITFB Activity & Audit Log"
      subtitle="Immutable event stream recorded in itfb_activity"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={error}
        isPermissionDenied={isPermissionDenied}
      />

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div className="d-flex align-items-center gap-2">
            <Activity size={18} className="text-info" />
            <h6 className="mb-0 fw-semibold">Module Activity Log</h6>
          </div>

          <div style={{ minWidth: 260 }}>
            <div className="input-group input-group-sm">
              <span
                className="input-group-text"
                style={{
                  backgroundColor: '#0B0F19',
                  borderColor: 'rgba(148, 163, 184, 0.28)',
                  color: '#94A3B8',
                }}
              >
                <Search size={14} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search reference, action, remarks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-4 small text-muted">Loading activity records...</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No activity records found"
            description="Activity events are created automatically whenever applications are drafted, submitted, reviewed, updated, or completed."
          />
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table table-hover">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Reference</th>
                  <th>Action & Summary</th>
                  <th>Transition</th>
                  <th>Remarks</th>
                  <th>Actor</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="small text-muted text-nowrap">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td>
                      {item.applicationId ? (
                        <Link
                          to={`/applications/${item.applicationId}`}
                          className="scbc-ref-code"
                        >
                          {item.referenceNumber || item.applicationId}
                        </Link>
                      ) : (
                        <span className="scbc-ref-code">
                          {item.referenceNumber || '—'}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="fw-semibold small">
                        {item.summary || item.action}
                      </div>
                      <div className="small text-muted">{item.action}</div>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap align-items-center gap-1">
                        {item.fromStatus && <StatusBadge status={item.fromStatus} />}
                        {item.fromStatus && item.toStatus && (
                          <span className="small text-muted">→</span>
                        )}
                        {item.toStatus && <StatusBadge status={item.toStatus} />}
                        {!item.fromStatus && !item.toStatus && (
                          <span className="small text-muted">—</span>
                        )}
                      </div>
                    </td>
                    <td className="small">{item.remarks || '—'}</td>
                    <td className="small text-muted">
                      {formatActorLabel(item.actor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
