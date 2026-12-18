import { Link } from 'react-router-dom';
import ConnectionBanner from '../components/ConnectionBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import { DFM_BASE_PATH, ROLES } from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import AppLayout from '../layouts/AppLayout.jsx';
import { formatDateTime } from '../utils/dateUtils.js';
import { formatActorLabel } from '../utils/formatters.js';

export default function ActivityLogPage({
  activities = [],
  kpis,
  loading = false,
  error = null,
  permissionDenied = false,
}) {
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;

  return (
    <AppLayout
      title="DFM Activity History"
      subtitle={
        isAdmin
          ? 'Immutable audit log across authorized DFM records'
          : 'Immutable audit history for your DFM actions'
      }
      kpis={kpis}
    >
      <ConnectionBanner error={error} permissionDenied={permissionDenied} />

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div>
            <h6 className="mb-0 fw-semibold text-white">Audit Trail (Append-Only)</h6>
            <div className="small text-secondary">
              {activities.length} recent event(s)
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading activity log..." />
        ) : activities.length === 0 ? (
          <EmptyState
            title="No activity recorded yet"
            description="Record creations, ledger updates, document actions, reviews, and completions are recorded here automatically."
          />
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Reference ID</th>
                  <th>Action</th>
                  <th>Transition</th>
                  <th>Actor</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((entry) => (
                  <tr key={entry.id}>
                    <td className="small text-secondary text-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td>
                      {entry.recordId ? (
                        <Link
                          to={`${DFM_BASE_PATH}/view/${entry.recordId}`}
                          className="scbc-ref-code"
                        >
                          {entry.referenceNumber || 'Record'}
                        </Link>
                      ) : (
                        entry.referenceNumber || '—'
                      )}
                    </td>
                    <td className="fw-semibold text-white small">{entry.action}</td>
                    <td className="small text-secondary text-nowrap">
                      {entry.previousStatus && entry.newStatus
                        ? `${entry.previousStatus} → ${entry.newStatus}`
                        : entry.newStatus || '—'}
                    </td>
                    <td className="small text-secondary">
                      {formatActorLabel(entry.actorName, entry.actorRole)} (
                      {entry.actorRole === 'admin' ? 'Admin' : 'Staff'})
                    </td>
                    <td className="small text-secondary">{entry.remarks || '—'}</td>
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
