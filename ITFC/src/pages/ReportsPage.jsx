import React, { useMemo } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import { CATEGORY_LIST } from '../constants/categories';
import { STATUS_LIST } from '../constants/statuses';
import { useApplications } from '../hooks/useApplications';
import { buildCsvContent, formatCurrency } from '../utils/formatters';

export default function ReportsPage() {
  const { applications, stats, loading, error } = useApplications();

  const paymentSummary = useMemo(() => {
    return applications.reduce(
      (acc, app) => {
        const fee = Number(app.payment?.feeAmount || 0);
        const paid = Number(app.payment?.paidAmount || 0);
        if (!Number.isNaN(fee)) acc.totalFees += fee;
        if (!Number.isNaN(paid)) acc.totalPaid += paid;
        const st = app.payment?.paymentStatus || 'Unpaid';
        acc.byStatus[st] = (acc.byStatus[st] || 0) + 1;
        return acc;
      },
      { totalFees: 0, totalPaid: 0, byStatus: {} }
    );
  }, [applications]);

  const byCategory = useMemo(() => {
    return CATEGORY_LIST.map((cat) => {
      const items = applications.filter((a) => a.taxpayerCategory === cat);
      return {
        category: cat,
        count: items.length,
        completed: items.filter((a) => a.status === 'Completed').length,
        pending: items.filter((a) => a.status === 'Pending Verification').length,
      };
    });
  }, [applications]);

  const exportCsv = () => {
    const csv = buildCsvContent(applications);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scbc-itfc-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1">ITFC Operational Reports</h2>
          <p className="small text-scbc-muted mb-0">
            Metrics computed directly from live Firestore{' '}
            <code>itfc_applications</code> records.
          </p>
        </div>

        <div className="d-flex gap-2 no-print">
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
            disabled={applications.length === 0}
            onClick={exportCsv}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {error && <FirebaseNoticeBanner error={error} />}

      {loading ? (
        <div className="scbc-panel p-4 text-center text-scbc-muted">
          Generating report from Firestore...
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div className="row g-3">
            <div className="col-md-3">
              <div className="scbc-stat-card">
                <div className="scbc-stat-label">Total Applications</div>
                <div className="scbc-stat-value">{stats.total}</div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="scbc-stat-card">
                <div className="scbc-stat-label">Completed Files</div>
                <div className="scbc-stat-value text-scbc-emerald">
                  {stats.completed}
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="scbc-stat-card">
                <div className="scbc-stat-label">Total Recorded Fees</div>
                <div className="scbc-stat-value fs-4 text-scbc-gold">
                  {formatCurrency(paymentSummary.totalFees)}
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="scbc-stat-card">
                <div className="scbc-stat-label">Total Collected</div>
                <div className="scbc-stat-value fs-4 text-scbc-cyan">
                  {formatCurrency(paymentSummary.totalPaid)}
                </div>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-6">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <div className="d-flex align-items-center gap-2">
                    <BarChart3 size={17} className="text-scbc-gold" />
                    <h3 className="h6 mb-0 fw-bold">Breakdown by Status</h3>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="table scbc-table">
                    <thead>
                      <tr>
                        <th>Workflow Status</th>
                        <th className="text-end">Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {STATUS_LIST.map((st) => (
                        <tr key={st}>
                          <td>{st}</td>
                          <td className="text-end font-mono fw-semibold">
                            {applications.filter((a) => a.status === st).length}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="scbc-panel h-100">
                <div className="scbc-panel-header">
                  <h3 className="h6 mb-0 fw-bold">
                    Breakdown by Taxpayer Category
                  </h3>
                </div>
                <div className="table-responsive">
                  <table className="table scbc-table">
                    <thead>
                      <tr>
                        <th>Taxpayer Category</th>
                        <th className="text-end">Total</th>
                        <th className="text-end">Pending</th>
                        <th className="text-end">Completed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byCategory.map((row) => (
                        <tr key={row.category}>
                          <td>{row.category}</td>
                          <td className="text-end font-mono fw-semibold">
                            {row.count}
                          </td>
                          <td className="text-end font-mono">{row.pending}</td>
                          <td className="text-end font-mono text-scbc-emerald">
                            {row.completed}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
