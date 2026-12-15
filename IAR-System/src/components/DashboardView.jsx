import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileCheck2,
  FolderKanban,
  Loader2,
  Plus,
  Printer,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { REQUEST_STATUSES } from '../utils/validation';

function formatDisplayDate(isoDate) {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function statusClass(status) {
  if (status === 'Completed') return 'ok';
  if (status === 'In Progress') return 'cyan';
  if (status === 'Rejected') return 'bad';
  return 'warn';
}

export default function DashboardView({
  requests,
  loading,
  onNewRequest,
  onEditRequest,
  onStatusChange,
  onDeleteRequest,
  onPreviewPdf,
  onDownloadPdf,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const counts = useMemo(() => {
    const summary = {
      total: requests.length,
      pending: 0,
      inProgress: 0,
      completed: 0,
      rejected: 0,
    };
    requests.forEach((item) => {
      if (item.status === 'Pending') summary.pending += 1;
      else if (item.status === 'In Progress') summary.inProgress += 1;
      else if (item.status === 'Completed') summary.completed += 1;
      else if (item.status === 'Rejected') summary.rejected += 1;
    });
    return summary;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests.filter((item) => {
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      const haystack = [
        item.requestId,
        item.clientId,
        item.clientInfo?.clientName,
        item.clientInfo?.nicNumber,
        item.auditRequest?.companyName,
        item.auditRequest?.auditType,
        item.finalReport?.overallAuditOpinion,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [requests, searchTerm, statusFilter]);

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Internal Audit Dashboard</h1>
        </div>
        <button type="button" className="btn btn-gold" onClick={onNewRequest}>
          <Plus size={17} /> New IAR
        </button>
      </div>

      {/* Automatic Dashboard Counts */}
      <div className="stats-grid">
        <div className="glass stat-card">
          <div className="stat-icon gold">
            <FolderKanban size={20} />
          </div>
          <div className="stat">
            {counts.total}
            <small>Total Requests</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon gold">
            <Clock size={20} />
          </div>
          <div className="stat">
            {counts.pending}
            <small>Pending</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon cyan">
            <Loader2 size={20} />
          </div>
          <div className="stat">
            {counts.inProgress}
            <small>In Progress</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div className="stat">
            {counts.completed}
            <small>Completed</small>
          </div>
        </div>

        <div className="glass stat-card">
          <div className="stat-icon bad">
            <XCircle size={20} />
          </div>
          <div className="stat">
            {counts.rejected}
            <small>Rejected</small>
          </div>
        </div>
      </div>

      {/* Full-Width Recent Internal Audit Reports Card (matching blue-circled layout) */}
      <div className="glass panel-card recent-table-card">
        <div className="panel-heading">
          <div>
            <h2>Recent Internal Audit Reports</h2>
            <p>Real-time Firestore audit request stream (Spark Free Plan)</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('All');
            }}
          >
            View All
          </button>
        </div>

        <div className="filter-bar">
          <div className="searchbar">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search Reference, Client ID, Company, NIC, Audit Type, or Opinion..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by status"
            style={{ minWidth: '175px', minHeight: '42px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {REQUEST_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading audit requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileCheck2 size={24} />
            </div>
            <h3>No IAR Requests Found</h3>
            <p>
              {requests.length === 0
                ? 'Click "New IAR" to create your first internal audit request.'
                : 'Try clearing your search query or changing the status filter.'}
            </p>
            {requests.length === 0 && (
              <button type="button" className="btn btn-gold btn-sm" onClick={onNewRequest}>
                <Plus size={15} /> Create First IAR
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Company</th>
                  <th>Audit Type</th>
                  <th>Opinion</th>
                  <th>Report Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((item) => {
                  const docId = item.id || item.requestId;
                  const currentStatus = item.status || 'Pending';
                  return (
                    <tr key={docId}>
                      <td>
                        <strong>{item.requestId}</strong>
                        <span className="table-sub muted">{item.clientId}</span>
                      </td>
                      <td>
                        <strong>{item.auditRequest?.companyName || '-'}</strong>
                        <span className="table-sub muted">
                          {item.clientInfo?.clientName || '-'}
                        </span>
                      </td>
                      <td>{item.auditRequest?.auditType || '-'}</td>
                      <td>{item.finalReport?.overallAuditOpinion || '-'}</td>
                      <td>{formatDisplayDate(item.finalReport?.reportDate)}</td>
                      <td>
                        <select
                          aria-label={`Status for ${item.requestId}`}
                          className={`status-pill-select ${statusClass(currentStatus)}`}
                          value={currentStatus}
                          onChange={(e) => onStatusChange(docId, e.target.value)}
                        >
                          {REQUEST_STATUSES.map((st) => (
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
                            title="Preview PDF Report"
                            onClick={() => onPreviewPdf(item)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="View / Edit Audit Details"
                            onClick={() => onEditRequest(item)}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Download PDF"
                            onClick={() => onDownloadPdf(item)}
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete Request"
                            onClick={() => onDeleteRequest(docId, item.requestId)}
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
    </div>
  );
}
