import { useState, useMemo, useCallback } from 'react';
import {
  BarChart3,
  FileDown,
  FileSpreadsheet,
  Users,
  Award,
  FilePlus2,
  CreditCard,
  Briefcase,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import { formatDate, formatCurrency, toDateValue } from '../../utils/formatters';
import { exportToCsv, exportReportToPdf } from '../../utils/exportUtils';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import EmptyState from '../../components/common/EmptyState';

const REPORT_TYPES = [
  { key: 'customers', label: 'Customer Reports', icon: Users },
  { key: 'guarantees', label: 'Guarantee Reports', icon: Award },
  { key: 'applications', label: 'Application Reports', icon: FilePlus2 },
  { key: 'payments', label: 'Payment Reports', icon: CreditCard },
  { key: 'employees', label: 'Employee Reports', icon: Briefcase },
  { key: 'pendingApplications', label: 'Pending Application Reports', icon: Clock },
  { key: 'expiredGuarantees', label: 'Expired Guarantee Reports', icon: AlertTriangle },
];

export default function ReportsPage() {
  const { addToast, systemSettings, companySettings } = useApp();
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: guarantees } = useCollection(COLLECTIONS.GUARANTEES);
  const { data: applications } = useCollection(COLLECTIONS.APPLICATIONS);
  const { data: payments } = useCollection(COLLECTIONS.PAYMENTS);
  const { data: employees } = useCollection(COLLECTIONS.EMPLOYEES);

  const [reportType, setReportType] = useState('customers');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const inDateRange = useCallback(
    (rawDate) => {
      if (!fromDate && !toDate) return true;
      const d = toDateValue(rawDate);
      if (!d) return false;
      const iso = d.toISOString().split('T')[0];
      if (fromDate && iso < fromDate) return false;
      if (toDate && iso > toDate) return false;
      return true;
    },
    [fromDate, toDate]
  );

  const reportData = useMemo(() => {
    const currency = systemSettings.currency;

    if (reportType === 'customers') {
      const rows = customers.filter((c) => inDateRange(c.createdAt));
      return {
        title: 'Customer Directory Report',
        headers: ['Customer ID', 'Name', 'Type', 'NIC / Reg No', 'Phone', 'City', 'Status', 'Registered'],
        rows: rows.map((c) => [
          c.customerCode || '—',
          c.fullName || '—',
          c.customerType || '—',
          c.nicOrRegNo || '—',
          c.phone || '—',
          c.city || '—',
          c.status || '—',
          formatDate(c.createdAt),
        ]),
        metrics: [
          { label: 'Records Matched', value: rows.length, icon: Users },
          {
            label: 'Active Customers',
            value: rows.filter((c) => c.status === 'Active').length,
            icon: Users,
            color: 'var(--emerald)',
          },
        ],
        breakdown: ['Active', 'Under Review', 'Inactive', 'Suspended'].map((st) => ({
          label: st,
          count: rows.filter((c) => c.status === st).length,
        })),
      };
    }

    if (reportType === 'guarantees') {
      const rows = guarantees.filter((g) => inDateRange(g.issueDate || g.createdAt));
      const totalAmt = rows.reduce((s, g) => s + (Number(g.amount) || 0), 0);
      return {
        title: 'Guarantee Portfolio Report',
        headers: ['Guarantee No', 'Customer', 'Type', 'Amount', 'Issue Date', 'Expiry Date', 'Status'],
        rows: rows.map((g) => [
          g.guaranteeNo || '—',
          g.customerName || '—',
          g.guaranteeType || '—',
          formatCurrency(g.amount, currency),
          formatDate(g.issueDate),
          formatDate(g.expiryDate),
          g.status || '—',
        ]),
        metrics: [
          { label: 'Guarantees Matched', value: rows.length, icon: Award },
          { label: 'Portfolio Value', value: formatCurrency(totalAmt, currency), icon: Award, color: 'var(--gold)' },
        ],
        breakdown: ['Active', 'Extended', 'Renewed', 'Expired', 'Cancelled'].map((st) => ({
          label: st,
          count: rows.filter((g) => g.status === st).length,
        })),
      };
    }

    if (reportType === 'applications' || reportType === 'pendingApplications') {
      const base =
        reportType === 'pendingApplications'
          ? applications.filter((a) =>
              ['Draft', 'Pending Verification', 'Documents Requested', 'Under Review'].includes(a.status)
            )
          : applications;
      const rows = base.filter((a) => inDateRange(a.applicationDate || a.createdAt));
      const totalAmt = rows.reduce((s, a) => s + (Number(a.guaranteeAmount) || 0), 0);
      return {
        title:
          reportType === 'pendingApplications'
            ? 'Pending Guarantee Applications Report'
            : 'All Guarantee Applications Report',
        headers: ['Application No', 'Applicant', 'Guarantee Type', 'Amount', 'Applied Date', 'Expiry Date', 'Status'],
        rows: rows.map((a) => [
          a.applicationNo || '—',
          a.customerName || '—',
          a.guaranteeType || '—',
          formatCurrency(a.guaranteeAmount, currency),
          formatDate(a.applicationDate),
          formatDate(a.expiryDate),
          a.status || '—',
        ]),
        metrics: [
          { label: 'Applications Matched', value: rows.length, icon: FilePlus2 },
          { label: 'Total Requested Value', value: formatCurrency(totalAmt, currency), icon: FilePlus2, color: 'var(--gold)' },
        ],
        breakdown: ['Pending Verification', 'Documents Requested', 'Approved', 'Issued', 'Rejected'].map((st) => ({
          label: st,
          count: rows.filter((a) => a.status === st).length,
        })),
      };
    }

    if (reportType === 'payments') {
      const rows = payments.filter((p) => inDateRange(p.paymentDate || p.createdAt));
      const collected = rows.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const outstanding = rows.reduce((s, p) => s + (Number(p.outstandingAmount) || 0), 0);
      return {
        title: 'Financial Payment Report',
        headers: ['Reference No', 'Customer', 'Guarantee No', 'Amount Paid', 'Outstanding', 'Method', 'Date', 'Status'],
        rows: rows.map((p) => [
          p.referenceNo || '—',
          p.customerName || '—',
          p.guaranteeNo || '—',
          formatCurrency(p.amount, currency),
          formatCurrency(p.outstandingAmount || 0, currency),
          p.method || '—',
          formatDate(p.paymentDate),
          p.status || '—',
        ]),
        metrics: [
          { label: 'Payments Matched', value: rows.length, icon: CreditCard },
          { label: 'Total Collected', value: formatCurrency(collected, currency), icon: CreditCard, color: 'var(--emerald)' },
          { label: 'Total Outstanding', value: formatCurrency(outstanding, currency), icon: AlertTriangle, color: '#FBBF24' },
        ],
        breakdown: ['Completed', 'Pending', 'Partial', 'Failed'].map((st) => ({
          label: st,
          count: rows.filter((p) => p.status === st).length,
        })),
      };
    }

    if (reportType === 'employees') {
      const rows = employees.filter((e) => inDateRange(e.joinDate || e.createdAt));
      return {
        title: 'Employee Roster Report',
        headers: ['Employee ID', 'Name', 'Designation', 'Department', 'Email', 'Phone', 'Join Date', 'Status'],
        rows: rows.map((e) => [
          e.employeeCode || '—',
          e.fullName || '—',
          e.designation || '—',
          e.department || '—',
          e.email || '—',
          e.phone || '—',
          formatDate(e.joinDate),
          e.status || '—',
        ]),
        metrics: [
          { label: 'Employees Matched', value: rows.length, icon: Briefcase },
          { label: 'Active Staff', value: rows.filter((e) => e.status === 'Active').length, icon: Briefcase, color: 'var(--emerald)' },
        ],
        breakdown: ['Active', 'On Leave', 'Suspended', 'Terminated'].map((st) => ({
          label: st,
          count: rows.filter((e) => e.status === st).length,
        })),
      };
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const expired = guarantees.filter(
      (g) =>
        (g.status === 'Expired' || (g.expiryDate && g.expiryDate < todayIso && g.status !== 'Cancelled')) &&
        inDateRange(g.expiryDate || g.createdAt)
    );
    const expiredVal = expired.reduce((s, g) => s + (Number(g.amount) || 0), 0);
    return {
      title: 'Expired Guarantees Report',
      headers: ['Guarantee No', 'Customer', 'Type', 'Amount', 'Issue Date', 'Expiry Date', 'Status'],
      rows: expired.map((g) => [
        g.guaranteeNo || '—',
        g.customerName || '—',
        g.guaranteeType || '—',
        formatCurrency(g.amount, currency),
        formatDate(g.issueDate),
        formatDate(g.expiryDate),
        g.status || '—',
      ]),
      metrics: [
        { label: 'Expired Guarantees', value: expired.length, icon: AlertTriangle, color: 'var(--bad)' },
        { label: 'Expired Exposure', value: formatCurrency(expiredVal, currency), icon: Award, color: '#FBBF24' },
      ],
      breakdown: [{ label: 'Expired', count: expired.length }],
    };
  }, [reportType, customers, guarantees, applications, payments, employees, inDateRange, systemSettings.currency]);

  const maxCount = Math.max(1, ...reportData.breakdown.map((b) => b.count));

  const handleExportCsv = () => {
    if (!reportData.rows.length) {
      addToast('No records available in the selected report filter to export.', 'warning', 'Empty Report');
      return;
    }
    exportToCsv(`ctfg-${reportType}-report`, reportData.headers, reportData.rows);
    addToast(`${reportData.title} exported as CSV / Excel.`, 'success', 'CSV Exported');
  };

  const handleExportPdf = () => {
    if (!reportData.rows.length) {
      addToast('No records available in the selected report filter to export.', 'warning', 'Empty Report');
      return;
    }
    const rangeLabel =
      fromDate || toDate
        ? `Date Range: ${fromDate || 'Beginning'} to ${toDate || 'Present'}`
        : 'Date Range: All Recorded Dates';
    exportReportToPdf({
      title: reportData.title,
      subtitle: rangeLabel,
      companyName: companySettings.companyName || 'CTFG Guarantee Limited',
      headers: reportData.headers,
      rows: reportData.rows,
      filename: `ctfg-${reportType}-report`,
    });
    addToast(`${reportData.title} exported as PDF.`, 'success', 'PDF Exported');
  };

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Intelligence', 'Reports & Analytics']}
        title="Corporate Reports & Exports"
        subtitle="Generate live Firestore reports across customers, guarantees, applications, payments, and staff with PDF and CSV/Excel export."
        count={reportData.rows.length}
        actions={
          <>
            <button type="button" className="btn" onClick={handleExportCsv}>
              <FileSpreadsheet size={16} />
              <span>Export CSV / Excel</span>
            </button>
            <button type="button" className="btn btn-gold" onClick={handleExportPdf}>
              <FileDown size={16} />
              <span>Export PDF</span>
            </button>
          </>
        }
      />

      <div className="ctfg-tabs">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          return (
            <button
              key={rt.key}
              type="button"
              className={`ctfg-tab ${reportType === rt.key ? 'active' : ''}`}
              onClick={() => setReportType(rt.key)}
            >
              <Icon size={14} />
              <span>{rt.label}</span>
            </button>
          );
        })}
      </div>

      <SummaryStrip items={reportData.metrics} />

      {/* Visual Status Distribution Bar Chart */}
      {reportData.rows.length > 0 && (
        <div className="glass">
          <h3 style={{ marginBottom: '0.85rem' }}>Distribution Breakdown</h3>
          <div className="grid g4">
            {reportData.breakdown.map((b) => (
              <div key={b.label}>
                <div className="row between" style={{ marginBottom: 6, fontSize: '0.82rem' }}>
                  <span style={{ color: 'var(--muted)' }}>{b.label}</span>
                  <strong className="mono">{b.count}</strong>
                </div>
                <div className="progress">
                  <div style={{ width: `${Math.round((b.count / maxCount) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass ctfg-table-card">
        <div className="ctfg-toolbar">
          <strong style={{ fontSize: '0.98rem' }}>{reportData.title}</strong>
          <div className="row">
            <label className="row" style={{ gap: 6, fontSize: '0.8rem', color: 'var(--muted)' }}>
              <span>From:</span>
              <input
                type="date"
                className="input"
                style={{ width: 'auto' }}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </label>
            <label className="row" style={{ gap: 6, fontSize: '0.8rem', color: 'var(--muted)' }}>
              <span>To:</span>
              <input
                type="date"
                className="input"
                style={{ width: 'auto' }}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </label>
            {(fromDate || toDate) && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
              >
                Clear Dates
              </button>
            )}
          </div>
        </div>

        {reportData.rows.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No Records Match Report Criteria"
            description="Add operational records in the respective management module or widen the selected date range filter."
          />
        ) : (
          <div className="table-wrap">
            <table className="ctfg-table">
              <thead>
                <tr>
                  {reportData.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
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
