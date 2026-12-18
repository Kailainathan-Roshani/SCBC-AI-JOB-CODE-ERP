import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  FileEdit,
  FilePlus2,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ConnectionBanner from '../components/ConnectionBanner.jsx';
import DocumentStatusBadge from '../components/DocumentStatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import KpiCards from '../components/KpiCards.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  DFM_BASE_PATH,
  DFM_STATUS_LIST,
  ROLES,
} from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDfmError } from '../firebase/firebaseConfig.js';
import AppLayout from '../layouts/AppLayout.jsx';
import { deleteDfmDraft } from '../services/dfmService.js';
import { formatMonitoringPeriod } from '../utils/dateUtils.js';
import { formatLkr } from '../utils/formatters.js';
import {
  canDeleteDraft,
  canEditRecord,
  filterDfmRecords,
} from '../utils/workflow.js';

const DEFAULT_FILTERS = {
  search: '',
  status: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export default function DfmDashboardPage({
  records = [],
  kpis,
  loading = false,
  error = null,
  permissionDenied = false,
}) {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { showSuccess, showError } = useToast();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = role === ROLES.ADMIN;

  const filteredRecords = useMemo(
    () => filterDfmRecords(records, filters),
    [records, filters]
  );

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.status !== 'ALL' ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo);

  const handleSelectStatus = (statusValue) => {
    setFilters((prev) => ({
      ...prev,
      status: prev.status === statusValue ? 'ALL' : statusValue,
    }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDfmDraft(deleteTarget.id, user);
      showSuccess(
        `Draft record ${deleteTarget.referenceNumber} was deleted.`,
        'Draft Deleted'
      );
      setDeleteTarget(null);
    } catch (err) {
      showError(formatDfmError(err), 'Delete Failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      title="DFM – Daily Finance & Monitoring Dashboard"
      subtitle={
        isAdmin
          ? 'Review all authorized DFM records and daily transaction summaries'
          : 'Manage your daily income, expense, and monitoring records'
      }
      kpis={kpis}
    >
      <ConnectionBanner error={error} permissionDenied={permissionDenied} />

      <KpiCards
        kpis={kpis}
        loading={loading}
        activeStatus={filters.status}
        onSelectStatus={handleSelectStatus}
      />

      {/* Search & Filters */}
      <div className="scbc-panel mb-4">
        <div className="scbc-panel-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-lg-4">
              <label htmlFor="dfm-search" className="form-label">
                Search Records
              </label>
              <div className="position-relative">
                <Search
                  size={16}
                  className="text-secondary position-absolute"
                  style={{ left: 12, top: '50%', transform: 'translateY(-50%)' }}
                  aria-hidden="true"
                />
                <input
                  id="dfm-search"
                  type="text"
                  className="form-control ps-5"
                  placeholder="Client, BR/PV No, TIN, or DFM Ref ID"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, search: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="col-12 col-sm-4 col-lg-2">
              <label htmlFor="dfm-status-filter" className="form-label">
                Status
              </label>
              <select
                id="dfm-status-filter"
                className="form-select"
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, status: e.target.value }))
                }
              >
                <option value="ALL">All Statuses</option>
                {DFM_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-6 col-sm-4 col-lg-2">
              <label htmlFor="dfm-date-from" className="form-label">
                Period From
              </label>
              <input
                id="dfm-date-from"
                type="date"
                className="form-control"
                value={filters.dateFrom}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                }
              />
            </div>

            <div className="col-6 col-sm-4 col-lg-2">
              <label htmlFor="dfm-date-to" className="form-label">
                Period To
              </label>
              <input
                id="dfm-date-to"
                type="date"
                className="form-control"
                value={filters.dateTo}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                }
              />
            </div>

            <div className="col-12 col-lg-2 d-grid">
              <button
                type="button"
                className="btn btn-scbc-outline d-inline-flex align-items-center justify-content-center gap-1"
                style={{ minHeight: 44 }}
                onClick={() => setFilters(DEFAULT_FILTERS)}
                disabled={!hasActiveFilters}
              >
                <RotateCcw size={15} />
                <span>Clear Filters</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="scbc-panel">
        <div className="scbc-panel-header">
          <div>
            <h6 className="mb-0 fw-semibold text-white">Financial Monitoring Records</h6>
            <div className="small text-secondary">
              Showing {filteredRecords.length} of {records.length} record(s)
            </div>
          </div>

          {role === ROLES.STAFF && (
            <Link
              to={`${DFM_BASE_PATH}/new`}
              className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
            >
              <FilePlus2 size={15} />
              <span>New DFM Record</span>
            </Link>
          )}
        </div>

        {loading ? (
          <LoadingState message="Syncing live DFM records..." />
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            title="No DFM records found"
            description={
              records.length === 0
                ? 'No financial monitoring records are stored yet for this authorized view.'
                : 'No records match your current search, status, or monitoring date filters.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  className="btn btn-sm btn-scbc-outline"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                >
                  Clear Filters
                </button>
              ) : role === ROLES.STAFF ? (
                <Link
                  to={`${DFM_BASE_PATH}/new`}
                  className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
                >
                  <FilePlus2 size={15} />
                  <span>New DFM Record</span>
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table scbc-table table-hover">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Client / Company Name</th>
                  <th>BR / PV Number</th>
                  <th>TIN Number</th>
                  <th>Monitoring Period</th>
                  <th className="text-end">Total Income</th>
                  <th className="text-end">Total Expenses</th>
                  <th className="text-end">Net Cash Flow</th>
                  <th>Document Status</th>
                  <th>Workflow Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => {
                  const summary = rec.summary || {};
                  const incomeMinor = summary.totalIncomeMinor ?? 0;
                  const expenseMinor = summary.totalExpensesMinor ?? 0;
                  const netMinor = summary.netCashFlowMinor ?? incomeMinor - expenseMinor;
                  const editable = canEditRecord(rec, user);
                  const deletable = canDeleteDraft(rec, user);

                  return (
                    <tr key={rec.id}>
                      <td>
                        <Link
                          to={`${DFM_BASE_PATH}/view/${rec.id}`}
                          className="scbc-ref-code"
                        >
                          {rec.referenceNumber || 'Pending'}
                        </Link>
                      </td>
                      <td className="fw-semibold text-white">
                        {rec.clientName || 'Untitled Client'}
                      </td>
                      <td className="text-secondary">{rec.brPvNumber || '—'}</td>
                      <td className="text-secondary">{rec.tinNumber || '—'}</td>
                      <td className="small text-secondary text-nowrap">
                        {formatMonitoringPeriod(
                          rec.monitoringStartDate,
                          rec.monitoringEndDate
                        )}
                      </td>
                      <td
                        className="text-end scbc-amount-cell"
                        style={{ color: '#10B981' }}
                      >
                        {formatLkr(incomeMinor)}
                      </td>
                      <td
                        className="text-end scbc-amount-cell"
                        style={{ color: '#EF4444' }}
                      >
                        {formatLkr(expenseMinor)}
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
                      <td className="text-end text-nowrap">
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-scbc-outline px-2 py-1"
                            title="View Record"
                            onClick={() => navigate(`${DFM_BASE_PATH}/view/${rec.id}`)}
                          >
                            <Eye size={14} />
                          </button>

                          {editable && (
                            <button
                              type="button"
                              className="btn btn-sm btn-scbc-outline px-2 py-1"
                              title="Edit Record"
                              onClick={() => navigate(`${DFM_BASE_PATH}/edit/${rec.id}`)}
                            >
                              <FileEdit size={14} />
                            </button>
                          )}

                          {deletable && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger px-2 py-1"
                              title="Delete Draft"
                              onClick={() => setDeleteTarget(rec)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Draft DFM Record"
        message={
          deleteTarget
            ? `Permanently delete Draft ${deleteTarget.referenceNumber} for ${deleteTarget.clientName || 'this client'}?`
            : ''
        }
        confirmLabel="Delete Draft"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  );
}
