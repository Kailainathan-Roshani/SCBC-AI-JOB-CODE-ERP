import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { STATUS_OPTIONS } from '../constants/sarConstants';
import { downloadSarPdf } from '../utils/pdfGenerator';

function getStatusClass(status) {
  switch (status) {
    case 'Completed':
      return 'ok';
    case 'In Progress':
      return 'cyan';
    case 'Rejected':
      return 'bad';
    default:
      return 'warn';
  }
}

function getOpinionBadgeClass(opinion) {
  if (opinion === 'Satisfactory') return 'ok';
  if (opinion === 'Satisfactory with Improvements') return 'gold';
  if (opinion === 'Unsatisfactory') return 'bad';
  return 'muted';
}

export default function DashboardView({
  reports,
  loading,
  onNewReport,
  onEditReport,
  onStatusChange,
  onDeleteReport,
  onPreviewPdf,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [busyId, setBusyId] = useState('');

  const stats = useMemo(() => {
    const counts = {
      total: reports.length,
      pending: 0,
      inProgress: 0,
      completed: 0,
      rejected: 0,
    };
    reports.forEach((r) => {
      if (r.status === 'Pending') counts.pending += 1;
      else if (r.status === 'In Progress') counts.inProgress += 1;
      else if (r.status === 'Completed') counts.completed += 1;
      else if (r.status === 'Rejected') counts.rejected += 1;
    });
    return counts;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      const client = r.clientInfo || {};
      const req = r.auditRequest || {};
      const finalRep = r.finalReport || {};
      const haystack = [
        req.requestId,
        client.clientId,
        client.societyName,
        client.registrationNo,
        client.nicNumber,
        req.auditType,
        finalRep.overallOpinion,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [reports, searchQuery, statusFilter]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
  };

  const handleInlineStatus = async (report, nextStatus) => {
    if (report.status === nextStatus) return;
    setBusyId(report.id);
    try {
      await onStatusChange(report.id, nextStatus, report.auditRequest?.requestId);
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!confirmDeleteItem) return;
    const item = confirmDeleteItem;
    setConfirmDeleteItem(null);
    await onDeleteReport(item.id, item.auditRequest?.requestId);
  };

  return (
    <div className="reveal">
      <div className="page-heading">
        <div>
          <span className="eyebrow">SAR Sub System</span>
          <h1>Society Audit Dashboard</h1>
          <p>Manage society audit requests, checklists, observations, recommendations, and final reports.</p>
        </div>
        <button type="button" className="btn btn-gold" onClick={onNewReport}>
          <Plus size={18} /> + New SAR
        </button>
      </div>

      {/* 5 Live Auto-Updating Stat Cards */}
      <div className="stats-grid-5">
        <div className="glass stat-card">
          <div className="stat-icon gold">
            <FileSpreadsheet size={22} />
          </div>
          <div className="stat">
            {stats.total}
            <small>Total Requests</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon warn">
            <Clock size={22} />
          </div>
          <div className="stat">
            {stats.pending}
            <small>Pending</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon cyan">
            <Loader2 size={22} />
          </div>
          <div className="stat">
            {stats.inProgress}
            <small>In Progress</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon green">
            <CheckCircle2 size={22} />
          </div>
          <div className="stat">
            {stats.completed}
            <small>Completed</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon bad">
            <XCircle size={22} />
          </div>
          <div className="stat">
            {stats.rejected}
            <small>Rejected</small>
          </div>
        </div>
      </div>

      {/* Full-Width Recent Society Audit Reports Card */}
      <div className="glass panel-card">
        <div className="panel-heading">
          <div>
            <h2>Recent Society Audit Reports</h2>
            <p>Real-time Firestore audit request stream</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleResetFilters}
            title="Reset search and status filters"
          >
            <RotateCcw size={14} /> View All
          </button>
        </div>

        <div className="filter-bar">
          <div className="searchbar">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search by Reference ID, Client ID, Society Name, Registration No., NIC, Audit Type, Opinion..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Loader2 size={24} />
            </div>
            <h3>Loading audit reports...</h3>
            <p>Connecting to report stream.</p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileSpreadsheet size={24} />
            </div>
            <h3>No Society Audit Reports Found</h3>
            <p>
              {reports.length === 0
                ? 'Start by creating your first Society Audit Report.'
                : 'No records match your current search or status filter.'}
            </p>
            <div className="row" style={{ justifyContent: 'center', marginTop: '1rem' }}>
              {reports.length > 0 && (
                <button type="button" className="btn btn-sm" onClick={handleResetFilters}>
                  Reset Filters
                </button>
              )}
              <button type="button" className="btn btn-gold btn-sm" onClick={onNewReport}>
                <Plus size={15} /> Create New SAR
              </button>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Society Name</th>
                  <th>Audit Type</th>
                  <th>Opinion</th>
                  <th>Report Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => {
                  const client = report.clientInfo || {};
                  const req = report.auditRequest || {};
                  const finalRep = report.finalReport || {};
                  const statusClass = getStatusClass(report.status);
                  const opinionClass = getOpinionBadgeClass(finalRep.overallOpinion);

                  return (
                    <tr key={report.id}>
                      <td>
                        <strong>{req.requestId || '-'}</strong>
                        <small className="table-sub">{client.clientId || '-'}</small>
                      </td>
                      <td>
                        <strong>{client.societyName || '-'}</strong>
                        <small className="table-sub">
                          Reg: {client.registrationNo || '-'}
                          {client.nicNumber ? ` • NIC: ${client.nicNumber}` : ''}
                        </small>
                      </td>
                      <td>
                        <span>{req.auditType || '-'}</span>
                        <small className="table-sub">
                          {req.financialYear ? `FY ${req.financialYear}` : '-'}
                        </small>
                      </td>
                      <td>
                        <span className={`badge ${opinionClass}`}>
                          {finalRep.overallOpinion || 'Pending'}
                        </span>
                      </td>
                      <td>{finalRep.reportDate || '-'}</td>
                      <td>
                        <select
                          aria-label={`Status for ${req.requestId}`}
                          className={`status-select ${statusClass}`}
                          value={report.status || 'Pending'}
                          disabled={busyId === report.id}
                          onChange={(e) => handleInlineStatus(report, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="row table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Preview PDF"
                            onClick={() => onPreviewPdf(report)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="View / Edit"
                            onClick={() => onEditReport(report)}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Download PDF"
                            onClick={() => downloadSarPdf(report)}
                          >
                            <Download size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete"
                            onClick={() => setConfirmDeleteItem(report)}
                          >
                            <Trash2 size={15} />
                          </button>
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

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm Delete">
          <div className="glass modal-card modal-card-sm">
            <h3>Delete Audit Report?</h3>
            <p>
              Are you sure you want to permanently delete{' '}
              <strong>{confirmDeleteItem.auditRequest?.requestId}</strong> (
              {confirmDeleteItem.clientInfo?.societyName})? This action cannot be undone.
            </p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setConfirmDeleteItem(null)}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={confirmDelete}>
                <Trash2 size={14} /> Delete Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
