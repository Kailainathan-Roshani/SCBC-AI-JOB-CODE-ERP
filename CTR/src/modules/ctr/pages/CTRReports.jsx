import React, { useMemo } from 'react';
import KpiCards from '../components/KpiCards';
import {
  CTR_ENTITY_TYPES,
  CTR_STATUS,
  CTR_STATUS_META,
} from '../constants';
import { useCTRApplications } from '../hooks/useCTRApplications';
import { formatCurrency } from '../utils/format';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function CTRReports() {
  const { applications, kpis, loading } = useCTRApplications();

  const statusBreakdown = useMemo(() => {
    return Object.values(CTR_STATUS).map((code) => ({
      code,
      label: CTR_STATUS_META[code]?.label || code,
      count: applications.filter((a) => a.status === code).length,
    }));
  }, [applications]);

  const entityBreakdown = useMemo(() => {
    return CTR_ENTITY_TYPES.map((type) => ({
      value: type.value,
      label: type.label,
      count: applications.filter((a) => a.company?.entityType === type.value).length,
    }));
  }, [applications]);

  const handleExportCsv = () => {
    const header = [
      'Reference Number',
      'Company Name',
      'Registration Number',
      'Entity Type',
      'Directors Count',
      'Workflow Status',
      'Document Status',
      'Total Fee (LKR)',
      'Amount Paid (LKR)',
      'Balance Due (LKR)',
      'Payment Status',
      'RAMIS Reference',
      'Corporate TIN',
    ];
    const rows = applications.map((app) => [
      app.referenceNumber || '',
      app.company?.name || '',
      app.company?.registrationNumber || '',
      app.company?.entityType || '',
      Array.isArray(app.directors) ? app.directors.length : 0,
      app.status || '',
      app.documentSummary?.status || '',
      app.fees?.totalFee ?? 0,
      app.payment?.amountPaid ?? 0,
      app.payment?.balanceDue ?? 0,
      app.payment?.status || '',
      app.ramisTracking?.ramisReference || '',
      app.corporateTin?.tinNumber || '',
    ]);

    const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ctr-applications-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      key: 'total',
      label: 'Total Applications',
      value: kpis.total,
      colorClass: 'ctr-kpi-gold',
      colClass: 'col-6 col-lg-3',
    },
    {
      key: 'completed',
      label: 'Completed Registrations',
      value: kpis.completed,
      colorClass: 'ctr-kpi-emerald',
      colClass: 'col-6 col-lg-3',
    },
    {
      key: 'billed',
      label: 'Total Billed',
      value: formatCurrency(kpis.totalFeeAmount),
      colorClass: 'ctr-kpi-sky',
      colClass: 'col-6 col-lg-3',
    },
    {
      key: 'collected',
      label: 'Total Collected',
      value: formatCurrency(kpis.totalCollectedAmount),
      colorClass: 'ctr-kpi-amber',
      colClass: 'col-6 col-lg-3',
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">CTR Operational Reports</h2>
          <p className="ctr-page-subtitle">
            Live breakdown by workflow stage, entity category, and fee collections.
          </p>
        </div>
        <button
          type="button"
          className="btn ctr-btn-gold"
          disabled={!applications.length}
          onClick={handleExportCsv}
        >
          <i className="bi bi-download me-1" />
          Export CSV
        </button>
      </header>

      <KpiCards items={summaryCards} />

      {loading ? (
        <div className="ctr-card text-center py-4">
          <div className="spinner-border text-warning" role="status" />
        </div>
      ) : (
        <div className="row g-3">
          <div className="col-lg-6">
            <section className="ctr-card h-100">
              <h3 className="h6 fw-bold mb-3" style={{ color: 'var(--ctr-gold-bright)' }}>
                Applications by Workflow Status
              </h3>
              <div className="d-flex flex-column gap-2">
                {statusBreakdown.map((item) => {
                  const pct = kpis.total > 0 ? Math.round((item.count / kpis.total) * 100) : 0;
                  return (
                    <div key={item.code}>
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="text-white">{item.label}</span>
                        <span style={{ color: '#9fb2cc' }}>
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div
                        className="progress"
                        style={{ height: '7px', background: 'rgba(255,255,255,0.08)' }}
                      >
                        <div
                          className="progress-bar"
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, #d4af37, #e8c65a)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="col-lg-6">
            <section className="ctr-card h-100">
              <h3 className="h6 fw-bold mb-3" style={{ color: 'var(--ctr-gold-bright)' }}>
                Applications by Entity Type
              </h3>
              <div className="ctr-table-wrap">
                <table className="table ctr-table">
                  <thead>
                    <tr>
                      <th>Entity Type</th>
                      <th className="text-end">Count</th>
                      <th className="text-end">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entityBreakdown.map((row) => {
                      const pct = kpis.total > 0 ? Math.round((row.count / kpis.total) * 100) : 0;
                      return (
                        <tr key={row.value}>
                          <td className="text-white">{row.label}</td>
                          <td className="text-end fw-bold">{row.count}</td>
                          <td className="text-end" style={{ color: '#9fb2cc' }}>
                            {pct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
