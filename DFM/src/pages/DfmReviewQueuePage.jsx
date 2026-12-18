import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import ConnectionBanner from '../components/ConnectionBanner.jsx';
import DocumentStatusBadge from '../components/DocumentStatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { DFM_BASE_PATH, DFM_STATUS, ROLES } from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import AppLayout from '../layouts/AppLayout.jsx';
import { formatMonitoringPeriod } from '../utils/dateUtils.js';
import { formatLkr } from '../utils/formatters.js';

export default function DfmReviewQueuePage({
  records = [],
  kpis,
  loading = false,
  error = null,
  permissionDenied = false,
}) {
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;

  const pendingRecords = useMemo(
    () => records.filter((rec) => rec.status === DFM_STATUS.PENDING_REVIEW),
    [records]
  );

  return (
    <AppLayout
      title={isAdmin ? 'DFM Review Queue' : 'Submitted · Pending Review'}
      subtitle={
        isAdmin
          ? 'Verify submitted transaction ledgers or return records with correction remarks'
          : 'Track your records currently awaiting Admin review'
      }
      kpis={kpis}
    >
      <ConnectionBanner error={error} permissionDenied={permissionDenied} />

      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div>
            <h6 className="mb-0 fw-semibold text-white">Pending Review Records</h6>
            <div className="small text-secondary">
              {pendingRecords.length} record(s) awaiting review
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading review queue..." />
        ) : pendingRecords.length === 0 ? (
          <EmptyState
            title="No records pending review"
            description="Submitted DFM records requiring administrative review will appear here automatically."
          />
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table table-hover">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Client / Company Name</th>
                  <th>Monitoring Period</th>
                  <th className="text-end">Total Income</th>
                  <th className="text-end">Total Expenses</th>
                  <th className="text-end">Net Cash Flow</th>
                  <th>Document Status</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingRecords.map((rec) => {
                  const s = rec.summary || {};
                  const netMinor =
                    s.netCashFlowMinor ?? (s.totalIncomeMinor ?? 0) - (s.totalExpensesMinor ?? 0);
                  return (
                    <tr key={rec.id}>
                      <td>
                        <Link
                          to={`${DFM_BASE_PATH}/view/${rec.id}`}
                          className="scbc-ref-code"
                        >
                          {rec.referenceNumber}
                        </Link>
                      </td>
                      <td className="fw-semibold text-white">{rec.clientName || 'Untitled'}</td>
                      <td className="small text-secondary text-nowrap">
                        {formatMonitoringPeriod(rec.monitoringStartDate, rec.monitoringEndDate)}
                      </td>
                      <td className="text-end scbc-amount-cell" style={{ color: '#10B981' }}>
                        {formatLkr(s.totalIncomeMinor ?? 0)}
                      </td>
                      <td className="text-end scbc-amount-cell" style={{ color: '#EF4444' }}>
                        {formatLkr(s.totalExpensesMinor ?? 0)}
                      </td>
                      <td
                        className="text-end scbc-amount-cell"
                        style={{ color: netMinor < 0 ? '#EF4444' : '#22D3EE' }}
                      >
                        {formatLkr(netMinor)}
                      </td>
                      <td>
                        <DocumentStatusBadge status={rec.documentStatus} />
                      </td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="text-end">
                        <Link
                          to={`${DFM_BASE_PATH}/view/${rec.id}`}
                          className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
                        >
                          <Eye size={14} />
                          <span>{isAdmin ? 'Review' : 'View'}</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
