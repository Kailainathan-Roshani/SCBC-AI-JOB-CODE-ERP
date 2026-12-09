import { ArrowUpDown, Edit3, Eye, History, RotateCcw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateOnly, formatDateTime } from '../utils/formatters.js';
import { F03StatusBadge } from './F03WorkflowStatus.jsx';

export default function F03ApplicationTable({
  rows = [],
  sortField,
  sortDir,
  onSort,
  isAdmin = false,
  onSoftDelete,
  onRestore,
}) {
  const thSort = (field, label) => (
    <th
      onClick={() => onSort?.(field)}
      style={{ cursor: onSort ? 'pointer' : 'default', userSelect: 'none' }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {label}
        {onSort && (
          <ArrowUpDown
            size={12}
            color={sortField === field ? '#EAB308' : '#64748B'}
          />
        )}
        {sortField === field && (
          <span style={{ fontSize: 10, color: '#EAB308' }}>{sortDir === 'asc' ? '▲' : '▼'}</span>
        )}
      </span>
    </th>
  );

  return (
    <div className="f03-table-wrap">
      <table className="f03-table">
        <thead>
          <tr>
            {thSort('applicationId', 'Application ID')}
            {thSort('registrationNumber', 'Reg. No.')}
            {thSort('companyName', 'Existing Company')}
            <th>Proposed Name(s)</th>
            {thSort('createdAt', 'Application Date')}
            {thSort('assignedStaff', 'Assigned Staff')}
            {thSort('currentStatus', 'Current Status')}
            {thSort('updatedAt', 'Last Updated')}
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((app) => {
            const proposed = [
              app.proposedNames?.proposedName1,
              app.proposedNames?.proposedName2,
              app.proposedNames?.proposedName3,
            ]
              .filter(Boolean)
              .join(' / ');

            return (
              <tr key={app.id}>
                <td>
                  <Link to={`/f03/applications/${app.id}`} style={{ color: '#22D3EE', fontWeight: 700 }}>
                    {app.applicationId || app.id.slice(0, 8)}
                  </Link>
                </td>
                <td>{app.companyDetails?.registrationNumber || '—'}</td>
                <td><strong>{app.companyDetails?.companyName || 'Unnamed'}</strong></td>
                <td style={{ maxWidth: 240, color: '#CBD5E1' }}>{proposed || '—'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatDateOnly(app.createdAt)}</td>
                <td>{app.companyDetails?.assignedStaff || app.createdByName || '—'}</td>
                <td><F03StatusBadge status={app.currentStatus} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(app.updatedAt)}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Link
                    to={`/f03/applications/${app.id}`}
                    className="f03-btn"
                    style={{ padding: '4px 8px', marginRight: 5 }}
                    title="View Application Details"
                  >
                    <Eye size={13} /> View
                  </Link>
                  {!app.isDeleted && (
                    <Link
                      to={`/f03/applications/${app.id}/edit`}
                      className="f03-btn f03-btn-gold"
                      style={{ padding: '4px 8px', marginRight: 5 }}
                      title="Edit Application"
                    >
                      <Edit3 size={13} /> Edit
                    </Link>
                  )}
                  <Link
                    to={`/f03/history?appId=${encodeURIComponent(app.id)}`}
                    className="f03-btn"
                    style={{ padding: '4px 8px', marginRight: 5 }}
                    title="View Application History"
                  >
                    <History size={13} />
                  </Link>
                  {isAdmin && !app.isDeleted && onSoftDelete && (
                    <button
                      type="button"
                      className="f03-btn f03-btn-danger"
                      style={{ padding: '4px 8px' }}
                      title="Soft Delete Application"
                      onClick={() => onSoftDelete(app)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  {isAdmin && app.isDeleted && onRestore && (
                    <button
                      type="button"
                      className="f03-btn f03-btn-emerald"
                      style={{ padding: '4px 8px' }}
                      title="Restore Soft-Deleted Application"
                      onClick={() => onRestore(app)}
                    >
                      <RotateCcw size={13} /> Restore
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
          {!rows.length && (
            <tr>
              <td colSpan={9} style={{ textAlign: 'center', color: '#94A3B8', padding: 20 }}>
                No F03 applications match the current search or filter criteria.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
