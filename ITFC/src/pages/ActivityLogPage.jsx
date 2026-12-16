import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Search } from 'lucide-react';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import { ACTIVITY_ACTIONS } from '../constants/collections';
import { useActivityFeed } from '../hooks/useActivityFeed';
import { formatDateTime } from '../utils/formatters';

export default function ActivityLogPage() {
  const { activities, loading, error } = useActivityFeed(200);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((item) => {
      if (actionFilter !== 'ALL' && item.action !== actionFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.referenceNumber,
        item.clientName,
        item.nic,
        item.summary,
        item.remarks,
        item.performedBy?.displayName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activities, search, actionFilter]);

  return (
    <div>
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1">Immutable Activity History</h2>
        <p className="small text-scbc-muted mb-0">
          Audit trail recorded in <code>itfc_activity</code> across drafts,
          submissions, reviews, payments, and RAMIS tracking.
        </p>
      </div>

      {error && <FirebaseNoticeBanner error={error} />}

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div className="d-flex align-items-center gap-2">
            <Activity size={17} className="text-scbc-cyan" />
            <h3 className="h6 mb-0 fw-bold">
              Activity Events ({filtered.length})
            </h3>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <div className="input-group input-group-sm" style={{ width: '240px' }}>
              <span className="input-group-text bg-dark border-secondary text-scbc-muted">
                <Search size={14} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search ref, NIC, summary..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-select form-select-sm"
              style={{ width: '210px' }}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="ALL">All Event Types</option>
              {Object.values(ACTIVITY_ACTIONS).map((act) => (
                <option key={act} value={act}>
                  {act.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-4 text-center text-scbc-muted">
            Loading Firestore activity log...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4 text-center text-scbc-muted">
            No activity records found.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover scbc-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Reference</th>
                  <th>Event</th>
                  <th>Transition</th>
                  <th>Summary &amp; Remarks</th>
                  <th>Actor</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="small text-scbc-muted text-nowrap">
                      {formatDateTime(item.createdAt || item.clientTimestamp)}
                    </td>
                    <td>
                      {item.applicationId ? (
                        <Link
                          to={`/applications/${item.applicationId}`}
                          className="font-mono fw-semibold text-scbc-cyan"
                        >
                          {item.referenceNumber || item.applicationId}
                        </Link>
                      ) : (
                        <span className="font-mono">
                          {item.referenceNumber || '—'}
                        </span>
                      )}
                      {item.clientName && (
                        <div className="small text-scbc-muted">
                          {item.clientName}
                        </div>
                      )}
                    </td>
                    <td className="small fw-semibold">
                      {item.action?.replace(/_/g, ' ') || 'EVENT'}
                    </td>
                    <td className="small text-scbc-muted">
                      {item.fromStatus || item.toStatus
                        ? `${item.fromStatus || 'New'} → ${item.toStatus || 'Deleted'}`
                        : '—'}
                    </td>
                    <td className="small">
                      <div>{item.summary}</div>
                      {item.remarks && (
                        <div className="text-scbc-muted mt-1">
                          Remarks: {item.remarks}
                        </div>
                      )}
                    </td>
                    <td className="small">
                      {item.performedBy?.displayName || 'System'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
