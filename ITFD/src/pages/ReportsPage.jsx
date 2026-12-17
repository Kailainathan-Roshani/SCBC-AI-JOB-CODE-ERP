import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  APPLICATION_STATUS,
  APPLICATION_STATUS_LIST,
  ASSESSMENT_YEAR_OPTIONS,
  PAYMENT_STATUS_LIST,
} from '../constants/statuses';
import { useItfdApplications } from '../hooks/useItfdApplications';
import { formatLkr, toJsDate } from '../utils/formatters';

function sanitizeCsvCell(value) {
  const text = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildReportsMetrics(applications = []) {
  const byStatus = {};
  APPLICATION_STATUS_LIST.forEach((st) => {
    byStatus[st] = 0;
  });

  const byPayment = {};
  PAYMENT_STATUS_LIST.forEach((st) => {
    byPayment[st] = { count: 0, totalFee: 0, paidAmount: 0 };
  });

  const monthlyMap = new Map();
  let totalFees = 0;
  let totalPaid = 0;
  let pendingVerificationCount = 0;
  let completedCount = 0;

  for (const app of applications) {
    if (byStatus[app.status] !== undefined) {
      byStatus[app.status] += 1;
    }
    if (app.status === APPLICATION_STATUS.PENDING_VERIFICATION) {
      pendingVerificationCount += 1;
    }
    if (app.status === APPLICATION_STATUS.COMPLETED) {
      completedCount += 1;
    }

    const appTotalFee = Number(app.totalFee || 0);
    const appPaidAmount = Number(app.paidAmount || 0);
    totalFees += Number.isFinite(appTotalFee) ? appTotalFee : 0;
    totalPaid += Number.isFinite(appPaidAmount) ? appPaidAmount : 0;

    const pKey = app.paymentStatus || 'Unpaid';
    if (!byPayment[pKey]) {
      byPayment[pKey] = { count: 0, totalFee: 0, paidAmount: 0 };
    }
    byPayment[pKey].count += 1;
    byPayment[pKey].totalFee += Number.isFinite(appTotalFee) ? appTotalFee : 0;
    byPayment[pKey].paidAmount += Number.isFinite(appPaidAmount)
      ? appPaidAmount
      : 0;

    const created = toJsDate(app.createdAt);
    if (created) {
      const monthKey = `${created.getFullYear()}-${String(
        created.getMonth() + 1
      ).padStart(2, '0')}`;
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + 1);
    }
  }

  const monthlyIntake = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));

  const outstandingFees = Math.max(0, totalFees - totalPaid);

  return {
    totalApplications: applications.length,
    pendingVerificationCount,
    completedCount,
    totalFees,
    totalPaid,
    outstandingFees,
    byStatus,
    byPayment,
    monthlyIntake,
  };
}

export default function ReportsPage() {
  const { applications, loading, error } = useItfdApplications();
  const [yearFilter, setYearFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (yearFilter && app.assessmentYear !== yearFilter) return false;
      if (fromDate || toDate) {
        const created = toJsDate(app.createdAt);
        if (!created) return false;
        const isoDay = created.toISOString().slice(0, 10);
        if (fromDate && isoDay < fromDate) return false;
        if (toDate && isoDay > toDate) return false;
      }
      return true;
    });
  }, [applications, yearFilter, fromDate, toDate]);

  const metrics = useMemo(
    () => buildReportsMetrics(filteredApps),
    [filteredApps]
  );

  const maxStatusCount = Math.max(
    1,
    ...Object.values(metrics.byStatus)
  );
  const maxMonthCount = Math.max(
    1,
    ...metrics.monthlyIntake.map((m) => m.count)
  );

  function handleExportCsv() {
    const headers = [
      'Reference Number',
      'Director Name',
      'Company Name',
      'PV Number',
      'Assessment Year',
      'Status',
      'Payment Status',
      'Total Fee (LKR)',
      'Paid Amount (LKR)',
      'Outstanding (LKR)',
    ];

    const lines = [headers.map(sanitizeCsvCell).join(',')];
    for (const app of filteredApps) {
      const fee = Number(app.totalFee || 0);
      const paid = Number(app.paidAmount || 0);
      lines.push(
        [
          app.referenceNumber,
          app.directorFullName,
          app.companyName,
          app.pvRegistrationNumber,
          app.assessmentYear,
          app.status,
          app.paymentStatus,
          fee.toFixed(2),
          paid.toFixed(2),
          Math.max(0, fee - paid).toFixed(2),
        ]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `itfd-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <h3 className="itfd-card-title">
            <BarChart3 size={18} className="text-warning" />
            <span>Operational Reports (Live Firestore Data)</span>
          </h3>
          <button
            type="button"
            className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
            disabled={!filteredApps.length}
            onClick={handleExportCsv}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="p-3">
          <div className="row g-2 align-items-end mb-3">
            <div className="col-12 col-md-4">
              <label className="form-label itfd-form-label">
                Assessment Year
              </label>
              <select
                className="form-select form-select-sm itfd-select"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
              >
                <option value="">All Assessment Years</option>
                {ASSESSMENT_YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label itfd-form-label">
                Created From
              </label>
              <input
                type="date"
                className="form-control form-control-sm itfd-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label itfd-form-label">Created To</label>
              <input
                type="date"
                className="form-control form-control-sm itfd-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          {loading && (
            <div className="text-center py-4">
              <div className="spinner-border text-warning mb-2" role="status" />
              <div className="small itfd-text-secondary">
                Calculating reports from live Firestore records...
              </div>
            </div>
          )}

          {error && (
            <div className="itfd-notice itfd-notice-red" role="alert">
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && (
            <>
              <div className="itfd-kpi-grid mb-4">
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Total Applications</div>
                  <div className="itfd-kpi-value text-warning">
                    {metrics.totalApplications}
                  </div>
                </div>
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Pending Verification</div>
                  <div className="itfd-kpi-value" style={{ color: '#fde047' }}>
                    {metrics.pendingVerificationCount}
                  </div>
                </div>
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Completed Applications</div>
                  <div className="itfd-kpi-value text-success">
                    {metrics.completedCount}
                  </div>
                </div>
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Total Fees Billed</div>
                  <div className="h5 fw-bold text-white mt-2 mb-0">
                    {formatLkr(metrics.totalFees)}
                  </div>
                </div>
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Collected Payments</div>
                  <div className="h5 fw-bold text-success mt-2 mb-0">
                    {formatLkr(metrics.totalPaid)}
                  </div>
                </div>
                <div className="itfd-panel p-3">
                  <div className="itfd-kpi-label">Outstanding Fees</div>
                  <div className="h5 fw-bold text-danger mt-2 mb-0">
                    {formatLkr(metrics.outstandingFees)}
                  </div>
                </div>
              </div>

              <div className="row g-3">
                {/* Applications by Status */}
                <div className="col-12 col-lg-6">
                  <div className="itfd-panel p-3 h-100">
                    <h4 className="h6 fw-bold text-warning mb-3">
                      Applications by Status
                    </h4>
                    <div className="d-flex flex-column gap-3">
                      {APPLICATION_STATUS_LIST.map((st) => {
                        const count = metrics.byStatus[st] || 0;
                        const pct = Math.round((count / maxStatusCount) * 100);
                        return (
                          <div key={st}>
                            <div className="d-flex justify-content-between small mb-1">
                              <span>{st}</span>
                              <span className="fw-bold">{count}</span>
                            </div>
                            <div className="itfd-bar-track">
                              <div
                                className="itfd-bar-fill"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: '#EAB308',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Monthly Application Intake */}
                <div className="col-12 col-lg-6">
                  <div className="itfd-panel p-3 h-100">
                    <h4 className="h6 fw-bold text-info mb-3">
                      Monthly Application Intake
                    </h4>
                    {!metrics.monthlyIntake.length ? (
                      <div className="small itfd-text-secondary">
                        No timestamped records available in the selected range.
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-3">
                        {metrics.monthlyIntake.map((m) => {
                          const pct = Math.round(
                            (m.count / maxMonthCount) * 100
                          );
                          return (
                            <div key={m.month}>
                              <div className="d-flex justify-content-between small mb-1">
                                <span className="itfd-mono">{m.month}</span>
                                <span className="fw-bold">{m.count}</span>
                              </div>
                              <div className="itfd-bar-track">
                                <div
                                  className="itfd-bar-fill"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: '#22D3EE',
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Summary Table */}
                <div className="col-12">
                  <div className="itfd-panel p-3">
                    <h4 className="h6 fw-bold text-warning mb-3">
                      Payment Summary
                    </h4>
                    <div className="itfd-table-wrap">
                      <table className="itfd-table">
                        <thead>
                          <tr>
                            <th>Payment Status</th>
                            <th>Applications</th>
                            <th>Total Billed (LKR)</th>
                            <th>Paid Amount (LKR)</th>
                            <th>Outstanding (LKR)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {PAYMENT_STATUS_LIST.map((pst) => {
                            const row = metrics.byPayment[pst] || {
                              count: 0,
                              totalFee: 0,
                              paidAmount: 0,
                            };
                            return (
                              <tr key={pst}>
                                <td className="fw-semibold">{pst}</td>
                                <td>{row.count}</td>
                                <td>{formatLkr(row.totalFee)}</td>
                                <td className="text-success">
                                  {formatLkr(row.paidAmount)}
                                </td>
                                <td className="text-danger">
                                  {formatLkr(
                                    Math.max(0, row.totalFee - row.paidAmount)
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
