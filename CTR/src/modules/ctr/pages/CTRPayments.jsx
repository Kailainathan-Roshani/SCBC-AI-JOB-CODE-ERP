import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import KpiCards from '../components/KpiCards';
import { PaymentStatusBadge, WorkflowStatusBadge } from '../components/StatusBadge';
import { CTR_PAYMENT_STATUS } from '../constants';
import { useCTRApplications } from '../hooks/useCTRApplications';
import { formatCurrency, formatDate } from '../utils/format';

export default function CTRPayments({ basePath = '' }) {
  const { applications, kpis, loading } = useCTRApplications();
  const [payFilter, setPayFilter] = useState('all');

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  const filtered = useMemo(() => {
    if (payFilter === 'all') return applications;
    return applications.filter((a) => a.payment?.status === payFilter);
  }, [applications, payFilter]);

  const totalOutstanding = Math.max(0, kpis.totalFeeAmount - kpis.totalCollectedAmount);

  const cards = [
    {
      key: 'billed',
      label: 'Total Fees Billed',
      value: formatCurrency(kpis.totalFeeAmount),
      colorClass: 'ctr-kpi-gold',
      colClass: 'col-md-4',
    },
    {
      key: 'collected',
      label: 'Total Collected',
      value: formatCurrency(kpis.totalCollectedAmount),
      colorClass: 'ctr-kpi-emerald',
      colClass: 'col-md-4',
    },
    {
      key: 'outstanding',
      label: 'Balance Outstanding',
      value: formatCurrency(totalOutstanding),
      colorClass: 'ctr-kpi-rose',
      colClass: 'col-md-4',
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <h2 className="ctr-page-title">Fees &amp; Payment Tracking</h2>
          <p className="ctr-page-subtitle">
            Monitor calculated CTR registration fees, receipts, and outstanding balances.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'All' },
            { key: CTR_PAYMENT_STATUS.UNPAID, label: 'Unpaid' },
            { key: CTR_PAYMENT_STATUS.PARTIAL, label: 'Partial' },
            { key: CTR_PAYMENT_STATUS.PAID, label: 'Paid' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className={`btn btn-sm ${payFilter === item.key ? 'ctr-btn-gold' : 'ctr-btn-navy'}`}
              onClick={() => setPayFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <KpiCards items={cards} />

      <section className="ctr-card">
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : !filtered.length ? (
          <div className="text-center py-4 small" style={{ color: '#9fb2cc' }}>
            No applications found for this payment status filter.
          </div>
        ) : (
          <div className="ctr-table-wrap">
            <table className="table ctr-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Company</th>
                  <th>Workflow</th>
                  <th>Total Fee</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Receipt</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
                  <tr key={app.id}>
                    <td className="fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                      {app.referenceNumber}
                    </td>
                    <td className="fw-semibold text-white">{app.company?.name || '—'}</td>
                    <td>
                      <WorkflowStatusBadge status={app.status} />
                    </td>
                    <td>{formatCurrency(app.fees?.totalFee || 0, app.fees?.currency || 'LKR')}</td>
                    <td className="text-success fw-semibold">
                      {formatCurrency(app.payment?.amountPaid || 0, app.fees?.currency || 'LKR')}
                    </td>
                    <td className="text-warning fw-semibold">
                      {formatCurrency(app.payment?.balanceDue || 0, app.fees?.currency || 'LKR')}
                    </td>
                    <td>
                      <PaymentStatusBadge status={app.payment?.status} />
                    </td>
                    <td className="small">
                      {app.payment?.receiptNumber ? (
                        <>
                          <div>{app.payment.receiptNumber}</div>
                          <div style={{ color: '#9fb2cc' }}>
                            {formatDate(app.payment.paymentDate)}
                          </div>
                        </>
                      ) : (
                        <span style={{ color: '#8ba0be' }}>—</span>
                      )}
                    </td>
                    <td className="text-end">
                      <Link
                        to={buildPath(`/applications/${app.id}`)}
                        className="btn btn-sm ctr-btn-outline-gold"
                      >
                        Update
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
