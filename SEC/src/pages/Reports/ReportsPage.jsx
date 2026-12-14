import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer, RefreshCw, BarChart3 } from 'lucide-react';
import { isFirebaseConfigured } from '../../firebase/firebase';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import { REPORT_TYPES, generateReport } from '../../services/reportService';
import { exportToCsv } from '../../utils/csvExport';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import { DataTable } from '../../components/tables/DataTable';

export function ReportsPage() {
  const { settings } = useSystemSettings();
  const [searchParams] = useSearchParams();
  const { data: companies } = useRealtimeCollection(COLLECTIONS.COMPANIES);

  const [reportType, setReportType] = useState('companyWise');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  const runReport = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const output = await generateReport(reportType, {
        startDate,
        endDate,
        companyId,
        status,
        search,
      });
      setRows(output.rows);
    } catch (err) {
      setError(err?.message || 'Unable to generate report.');
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate, companyId, status, search]);

  useEffect(() => {
    runReport();
  }, [runReport]);

  const columns = useMemo(() => {
    switch (reportType) {
      case 'companyWise':
        return [
          { key: 'companyName', label: 'Company Name', sortable: true },
          { key: 'registrationNumber', label: 'Reg. Number', sortable: true },
          { key: 'resolutionsCount', label: 'Resolutions', sortable: true },
          { key: 'meetingsCount', label: 'Meetings', sortable: true },
          { key: 'pendingActionsCount', label: 'Pending Actions', sortable: true },
          { key: 'companyStatus', label: 'Status', render: (r) => <StatusBadge status={r.companyStatus} /> },
        ];
      case 'resolutions':
        return [
          { key: 'referenceNumber', label: 'Reference', sortable: true },
          { key: 'title', label: 'Title', sortable: true },
          { key: 'companyName', label: 'Company', sortable: true },
          { key: 'resolutionType', label: 'Type' },
          {
            key: 'resolutionDate',
            label: 'Date',
            render: (r) => formatDate(r.resolutionDate, settings.dateFormat),
          },
          { key: 'approvalStatus', label: 'Approval', render: (r) => <StatusBadge status={r.approvalStatus} /> },
        ];
      case 'meetings':
        return [
          { key: 'referenceNumber', label: 'Reference', sortable: true },
          { key: 'title', label: 'Meeting Title', sortable: true },
          { key: 'companyName', label: 'Company' },
          { key: 'meetingType', label: 'Type' },
          {
            key: 'meetingDate',
            label: 'Date',
            render: (r) => formatDate(r.meetingDate, settings.dateFormat),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ];
      case 'attendance':
        return [
          { key: 'name', label: 'Participant', sortable: true },
          { key: 'designation', label: 'Designation' },
          { key: 'meetingTitle', label: 'Meeting' },
          { key: 'companyName', label: 'Company' },
          {
            key: 'meetingDate',
            label: 'Date',
            render: (r) => formatDate(r.meetingDate, settings.dateFormat),
          },
          { key: 'attendanceStatus', label: 'Attendance', render: (r) => <StatusBadge status={r.attendanceStatus} /> },
        ];
      case 'approvals':
        return [
          { key: 'resolutionRef', label: 'Reference', sortable: true },
          { key: 'resolutionTitle', label: 'Resolution', sortable: true },
          { key: 'companyName', label: 'Company' },
          { key: 'approvedBy', label: 'Approved By', render: (r) => r.approvedBy || '—' },
          {
            key: 'approvalDate',
            label: 'Date',
            render: (r) => formatDate(r.approvalDate, settings.dateFormat),
          },
          { key: 'approvalStatus', label: 'Status', render: (r) => <StatusBadge status={r.approvalStatus} /> },
        ];
      case 'pendingActions':
        return [
          { key: 'description', label: 'Action Description', sortable: true },
          { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—' },
          { key: 'assignedPerson', label: 'Assigned To' },
          { key: 'priority', label: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
          { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate, settings.dateFormat) },
          {
            key: 'effectiveStatus',
            label: 'Status',
            render: (r) => <StatusBadge status={r.effectiveStatus || r.status} />,
          },
        ];
      case 'coordination':
        return [
          { key: 'taskRef', label: 'Task Ref', sortable: true },
          { key: 'title', label: 'Task Title', sortable: true },
          { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—' },
          { key: 'assignedPerson', label: 'Assigned To' },
          { key: 'progress', label: 'Progress', render: (r) => `${r.progress || 0}%` },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ];
      default:
        return [
          { key: 'eventType', label: 'Event Type', sortable: true },
          { key: 'entityType', label: 'Module' },
          { key: 'entityLabel', label: 'Record' },
          { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—' },
          { key: 'createdAt', label: 'Timestamp', render: (r) => formatDateTime(r.createdAt) },
        ];
    }
  }, [reportType, settings.dateFormat]);

  const handleExportCsv = () => {
    const exportCols = columns.map((c) => ({ key: c.key, label: c.label }));
    exportToCsv(`sec-${reportType}-report`, exportCols, rows);
  };

  const activeLabel = REPORT_TYPES.find((r) => r.value === reportType)?.label || 'Report';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>Filter live Firestore data across all governance modules, print PDFs, and export CSV.</p>
        </div>

        <div className="row no-print">
          <button type="button" className="btn btn-sm" onClick={runReport} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Generate PDF / Print
          </button>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <FirebaseNotice error={error} />

      <div className="tabs no-print">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.value}
            type="button"
            className={`tab-btn ${reportType === rt.value ? 'active' : ''}`}
            onClick={() => {
              setReportType(rt.value);
              setStatus('');
            }}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <div className="glass toolbar no-print">
        <SearchBar value={search} onChange={setSearch} placeholder="Filter report rows..." />
        <div className="toolbar-filters">
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Start Date"
            style={{ width: 'auto' }}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="End Date"
            style={{ width: 'auto' }}
          />
          {(startDate || endDate || companyId || status || search) && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setCompanyId('');
                setStatus('');
                setSearch('');
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1rem 1.35rem' }}>
        <div className="row between">
          <div className="row">
            <BarChart3 size={18} className="gold-text" />
            <strong>{activeLabel}</strong>
          </div>
          <span className="badge gold">{rows.length} matching records</span>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        pageSize={Number(settings.defaultPageSize) || 10}
        emptyTitle="No matching report records"
        emptyDescription="Adjust your date range, company filter, or search query."
      />
    </div>
  );
}
