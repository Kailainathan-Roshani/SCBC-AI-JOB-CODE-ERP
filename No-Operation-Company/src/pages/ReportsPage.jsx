import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Download,
  FilePlus2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApplicationsTable } from '../components/ApplicationsTable/ApplicationsTable';
import '../styles/buttons.css';
import '../styles/formSections.css';
import './ApplicationsPage.css';
import './DashboardPage.css';

const REPORT_STATUSES = ['All', 'Draft', 'Pending', 'Submitted', 'Completed'];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ReportsPage({ applications, stats, loading, error, onRefresh, onNotify }) {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((rec) => {
      if (statusFilter !== 'All' && rec.statusLabel !== statusFilter) return false;

      const rawDate = (rec.submittedAtIso || rec.updatedAtIso || rec.createdAtIso || '').slice(
        0,
        10
      );
      if (dateFrom && rawDate && rawDate < dateFrom) return false;
      if (dateTo && rawDate && rawDate > dateTo) return false;

      if (!q) return true;
      return [
        rec.referenceNumber,
        rec.companyDetails?.companyName,
        rec.companyDetails?.registrationNumber,
        rec.financialYearDetails?.reportingPeriod,
        rec.statusLabel,
      ].some((v) =>
        String(v || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [applications, dateFrom, dateTo, searchQuery, statusFilter]);

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      if (onNotify) {
        onNotify('info', 'No Records to Export', 'Adjust filters to include at least one record.');
      }
      return;
    }

    const headers = [
      'Submission Reference',
      'Status',
      'Company Name',
      'Registration Number',
      'Company Type',
      'Reporting Period',
      'FY Start Date',
      'FY End Date',
      'Directors Count',
      'Documents Count',
      'Record Date',
    ];

    const rows = filteredRecords.map((rec) => [
      rec.referenceNumber,
      rec.statusLabel,
      rec.companyDetails?.companyName || '',
      rec.companyDetails?.registrationNumber || '',
      rec.companyDetails?.companyType || '',
      rec.financialYearDetails?.reportingPeriod || '',
      rec.financialYearDetails?.startDate || '',
      rec.financialYearDetails?.endDate || '',
      (rec.directors || []).length,
      (rec.documents || []).length,
      (rec.submittedAtIso || rec.updatedAtIso || rec.createdAtIso || '').slice(0, 10),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CTFN_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    if (onNotify) {
      onNotify(
        'success',
        'CSV Report Exported',
        `Downloaded ${filteredRecords.length} record(s) from Cloud Firestore.`
      );
    }
  };

  return (
    <div className="stack reveal">
      <section className="glass" aria-label="CTFN Reports & Exports">
        <div className="row between" style={{ marginBottom: '1.15rem' }}>
          <div>
            <span className="eyebrow">ANALYTICS &amp; REPORTING</span>
            <h2 style={{ marginTop: '.2rem' }}>CTFN Filing Reports</h2>
            <p style={{ marginBottom: 0 }}>
              Generate status breakdowns, filter Firestore records by filing window, and export
              audit-ready CSV or official PDF statements.
            </p>
          </div>

          <div className="row">
            <button type="button" className="btn" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={15} className={loading ? 'ctfn-spin' : ''} />
              <span>Refresh Data</span>
            </button>

            <button
              type="button"
              className="btn btn-gold"
              onClick={handleExportCsv}
              disabled={loading || filteredRecords.length === 0}
            >
              <Download size={15} />
              <span>Export CSV Report</span>
            </button>

            <button
              type="button"
              className="btn btn-green"
              onClick={() => navigate('/form?new=1')}
            >
              <FilePlus2 size={15} />
              <span>New CTFN Application</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="notice error" role="alert">
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <div className="kpi-grid" style={{ marginBottom: '1.35rem' }}>
          <div className="glass kpi-card">
            <div className="row between" style={{ marginBottom: '.3rem' }}>
              <span className="kpi-label">Filtered Matches</span>
              <BarChart3 size={16} color="#22D3EE" />
            </div>
            <div className="stat">
              {loading ? '—' : filteredRecords.length}
              <small>Of {stats.total} total Firestore records</small>
            </div>
          </div>

          <div className="glass kpi-card gold">
            <span className="kpi-label">Draft Filings</span>
            <div className="stat" style={{ color: 'var(--gold)' }}>
              {loading ? '—' : stats.draft}
              <small>Open for editing</small>
            </div>
          </div>

          <div className="glass kpi-card">
            <span className="kpi-label">Pending Review</span>
            <div className="stat" style={{ color: '#FBBF24' }}>
              {loading ? '—' : stats.pending}
              <small>Awaiting final submission</small>
            </div>
          </div>

          <div className="glass kpi-card cyan">
            <span className="kpi-label">Submitted</span>
            <div className="stat" style={{ color: 'var(--cyan)' }}>
              {loading ? '—' : stats.submitted}
              <small>Official CTFN statements</small>
            </div>
          </div>

          <div className="glass kpi-card emerald">
            <span className="kpi-label">Completed</span>
            <div className="stat" style={{ color: 'var(--emerald)' }}>
              {loading ? '—' : stats.completed}
              <small>Archived &amp; finalized</small>
            </div>
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: '1.15rem' }}>
          <div className="field">
            <label htmlFor="report-date-from">From Date</label>
            <input
              id="report-date-from"
              type="date"
              className="input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="report-date-to">To Date</label>
            <input
              id="report-date-to"
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        <div className="toolbar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Filter report by reference, company, registration no...."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-pills" role="group" aria-label="Filter report by status">
            {REPORT_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <ApplicationsTable
          records={filteredRecords}
          loading={loading}
          emptyTitle="No Matching Report Records"
          emptyMessage="Adjust your status or date range filters to generate a matching CTFN report."
          onViewApplication={(rec) => navigate(`/applications/${rec.submissionId}`)}
          onEditDraft={(rec) => navigate(`/form/${rec.submissionId}`)}
          onViewConfirmation={(rec) => navigate(`/confirmation/${rec.submissionId}`)}
          onCreateNew={() => navigate('/form?new=1')}
        />
      </section>
    </div>
  );
}
