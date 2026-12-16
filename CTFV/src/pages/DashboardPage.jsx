import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  formatLKR,
  formatDate,
  getStatusBadgeClass,
  daysUntil,
} from '../utils/formatters';
import { buildMonthlySeries, roundMoney } from '../utils/vatEngine';

const CHART_COLORS = {
  gold: '#EAB308',
  emerald: '#10B981',
  cyan: '#22D3EE',
  bad: '#F87171',
  muted: '#94A3B8',
};

const tooltipStyle = {
  backgroundColor: '#111827',
  border: '1px solid rgba(148,163,184,0.28)',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '0.84rem',
};

export default function DashboardPage() {
  const {
    companies,
    clients,
    vatRegistrations,
    sales,
    purchases,
    vatCalculations,
    vatReturns,
    vatPayments,
    documents,
    setActiveModule,
    setPreviewDoc,
  } = useApp();

  const metrics = useMemo(() => {
    const vatRegisteredCompanyIds = new Set(
      vatRegistrations
        .filter((r) => String(r.status || '').toLowerCase() === 'active')
        .map((r) => r.companyId)
        .filter(Boolean)
    );

    const totalSales = roundMoney(
      sales.reduce((acc, s) => acc + Number(s.totalAmount || s.taxableAmount || 0), 0)
    );
    const totalPurchases = roundMoney(
      purchases.reduce((acc, p) => acc + Number(p.totalAmount || p.taxableAmount || 0), 0)
    );
    const totalOutputVat = roundMoney(
      sales.reduce((acc, s) => acc + Number(s.vatAmount || 0), 0)
    );
    const totalInputVat = roundMoney(
      purchases.reduce(
        (acc, p) => acc + (p.inputVatEligible !== false ? Number(p.vatAmount || 0) : 0),
        0
      )
    );
    const totalVatPayable = Math.max(0, roundMoney(totalOutputVat - totalInputVat));

    const pendingReturns = vatReturns.filter((r) =>
      ['draft', 'prepared', 'pending', 'overdue'].includes(
        String(r.status || '').toLowerCase()
      )
    );

    const upcomingDeadlinesList = vatReturns
      .filter((r) => {
        if (!r.dueDate) return false;
        const status = String(r.status || '').toLowerCase();
        if (status === 'paid') return false;
        const d = daysUntil(r.dueDate);
        return d !== null && d <= 45;
      })
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));

    return {
      totalCompanies: companies.length,
      totalClients: clients.length,
      vatRegisteredCount: vatRegisteredCompanyIds.size,
      totalSales,
      totalPurchases,
      totalOutputVat,
      totalInputVat,
      totalVatPayable,
      pendingReturns,
      upcomingDeadlinesList,
    };
  }, [companies, clients, vatRegistrations, sales, purchases, vatReturns]);

  const monthlySeries = useMemo(
    () => buildMonthlySeries(sales, purchases, vatPayments, 6),
    [sales, purchases, vatPayments]
  );

  const paymentStatusData = useMemo(() => {
    const buckets = { Paid: 0, Pending: 0, Partial: 0, Overdue: 0 };
    vatPayments.forEach((p) => {
      const s = String(p.status || 'Pending').toLowerCase();
      const amt = Number(p.amountPaid || 0);
      if (s === 'paid') buckets.Paid = roundMoney(buckets.Paid + amt);
      else if (s === 'partial') buckets.Partial = roundMoney(buckets.Partial + amt);
      else if (s === 'overdue') buckets.Overdue = roundMoney(buckets.Overdue + amt);
      else buckets.Pending = roundMoney(buckets.Pending + amt);
    });

    // Include unpaid VAT returns in Pending / Overdue if no matching payment covers them
    vatReturns.forEach((r) => {
      const status = String(r.status || '').toLowerCase();
      if (['draft', 'prepared', 'pending', 'submitted'].includes(status)) {
        const d = daysUntil(r.dueDate);
        const payable = Number(r.vatPayable || 0);
        if (payable > 0) {
          if (d !== null && d < 0) buckets.Overdue = roundMoney(buckets.Overdue + payable);
          else buckets.Pending = roundMoney(buckets.Pending + payable);
        }
      }
    });

    return [
      { name: 'Paid', value: buckets.Paid, color: CHART_COLORS.emerald },
      { name: 'Pending', value: buckets.Pending, color: CHART_COLORS.gold },
      { name: 'Partial', value: buckets.Partial, color: CHART_COLORS.cyan },
      { name: 'Overdue', value: buckets.Overdue, color: CHART_COLORS.bad },
    ].filter((x) => x.value > 0);
  }, [vatPayments, vatReturns]);

  const recentTransactions = useMemo(() => {
    const merged = [
      ...sales.map((s) => ({
        id: `sale-${s.id}`,
        kind: 'Sale',
        invoiceNumber: s.invoiceNumber,
        party: s.customerName,
        companyName: s.companyName || '—',
        date: s.invoiceDate || formatDate(s.createdAt),
        vatAmount: Number(s.vatAmount || 0),
        totalAmount: Number(s.totalAmount || 0),
      })),
      ...purchases.map((p) => ({
        id: `pur-${p.id}`,
        kind: 'Purchase',
        invoiceNumber: p.invoiceNumber,
        party: p.supplierName,
        companyName: p.companyName || '—',
        date: p.invoiceDate || formatDate(p.createdAt),
        vatAmount: Number(p.vatAmount || 0),
        totalAmount: Number(p.totalAmount || 0),
      })),
    ];
    return merged
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 7);
  }, [sales, purchases]);

  const recentActivities = useMemo(() => {
    const events = [
      ...companies.map((c) => ({
        id: `co-${c.id}`,
        title: `Company Registered: ${c.companyName}`,
        meta: `${c.registrationNumber} • ${c.status}`,
        date: c.registrationDate || formatDate(c.createdAt),
      })),
      ...vatRegistrations.map((v) => ({
        id: `vr-${v.id}`,
        title: `VAT Reg ${v.vatNumber} (${v.companyName || 'Company'})`,
        meta: `Status: ${v.status}`,
        date: v.effectiveDate || v.registrationDate || formatDate(v.createdAt),
      })),
      ...vatCalculations.map((vc) => ({
        id: `vc-${vc.id}`,
        title: `VAT Calculated for ${vc.companyName || 'Company'} (${vc.period})`,
        meta: `Payable: ${formatLKR(vc.vatPayable)}`,
        date: formatDate(vc.createdAt),
      })),
      ...vatReturns.map((r) => ({
        id: `ret-${r.id}`,
        title: `VAT Return ${r.vatPeriod} – ${r.companyName || 'Company'}`,
        meta: `${r.status} • Payable ${formatLKR(r.vatPayable)}`,
        date: r.submissionDate || formatDate(r.createdAt),
      })),
      ...vatPayments.map((p) => ({
        id: `pay-${p.id}`,
        title: `VAT Payment Ref ${p.referenceNumber}`,
        meta: `${formatLKR(p.amountPaid)} • ${p.status}`,
        date: p.paymentDate || formatDate(p.createdAt),
      })),
    ];
    return events
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 7);
  }, [companies, vatRegistrations, vatCalculations, vatReturns, vatPayments]);

  const summaryCards = [
    {
      label: 'Total Companies',
      value: metrics.totalCompanies,
      sub: 'Registered business entities',
      accent: 'gold-accent',
      color: 'var(--gold)',
    },
    {
      label: 'Total Clients',
      value: metrics.totalClients,
      sub: 'Active & linked customer accounts',
      accent: 'cyan-accent',
      color: 'var(--cyan)',
    },
    {
      label: 'VAT Registered Companies',
      value: metrics.vatRegisteredCount,
      sub: `${vatRegistrations.length} total VAT filings`,
      accent: 'emerald-accent',
      color: 'var(--emerald)',
    },
    {
      label: 'Total Sales',
      value: formatLKR(metrics.totalSales),
      sub: `${sales.length} sales invoices`,
      accent: 'emerald-accent',
      color: 'var(--emerald)',
    },
    {
      label: 'Total Purchases',
      value: formatLKR(metrics.totalPurchases),
      sub: `${purchases.length} purchase invoices`,
      accent: 'cyan-accent',
      color: 'var(--cyan)',
    },
    {
      label: 'Total Output VAT',
      value: formatLKR(metrics.totalOutputVat),
      sub: 'Collected on taxable sales',
      accent: 'gold-accent',
      color: 'var(--gold)',
    },
    {
      label: 'Total Input VAT',
      value: formatLKR(metrics.totalInputVat),
      sub: 'Eligible claimable VAT',
      accent: 'emerald-accent',
      color: 'var(--emerald)',
    },
    {
      label: 'Total VAT Payable',
      value: formatLKR(metrics.totalVatPayable),
      sub: 'Output VAT − Eligible Input VAT',
      accent: metrics.totalVatPayable > 0 ? 'gold-accent' : 'emerald-accent',
      color: 'var(--gold)',
    },
    {
      label: 'Pending VAT Returns',
      value: metrics.pendingReturns.length,
      sub: 'Awaiting submission or payment',
      accent: metrics.pendingReturns.length > 0 ? 'bad-accent' : 'emerald-accent',
      color: metrics.pendingReturns.length > 0 ? 'var(--bad)' : 'var(--emerald)',
    },
    {
      label: 'Upcoming VAT Deadlines',
      value: metrics.upcomingDeadlinesList.length,
      sub: 'Due within 45 days / overdue',
      accent: metrics.upcomingDeadlinesList.length > 0 ? 'bad-accent' : 'cyan-accent',
      color: metrics.upcomingDeadlinesList.length > 0 ? 'var(--bad)' : 'var(--cyan)',
    },
  ];

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.2rem' }}>
        <div>
          <span className="eyebrow">Real-Time Firestore Overview</span>
          <h1>CTFV Executive VAT Dashboard</h1>
          <p style={{ marginBottom: 0 }}>
            Live Sri Lankan VAT compliance metrics, sales &amp; purchase summaries, return
            deadlines, and document tracking.
          </p>
        </div>
      </div>

      {/* Quick Access Buttons */}
      <div className="glass" style={{ marginBottom: '1.2rem', padding: '1rem 1.25rem' }}>
        <div className="row between">
          <strong>Quick Access</strong>
          <div className="row">
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => setActiveModule('companies')}
            >
              + Add Company
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('clients')}
            >
              + Add Client
            </button>
            <button
              type="button"
              className="btn btn-green btn-sm"
              onClick={() => setActiveModule('sales')}
            >
              + Record Sale
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('purchases')}
            >
              + Record Purchase
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('vat-calculation')}
            >
              Calculate VAT
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('vat-returns')}
            >
              Prepare VAT Return
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('reports')}
            >
              Reports &amp; Upload
            </button>
          </div>
        </div>
      </div>

      {/* 10 Real-Time Summary Cards */}
      <div className="g5" style={{ marginBottom: '1.3rem' }}>
        {summaryCards.map((c) => (
          <div key={c.label} className={`glass kpi-card ${c.accent}`}>
            <small className="muted" style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>
              {c.label}
            </small>
            <div className="stat" style={{ color: c.color }}>
              {c.value}
            </div>
            <small className="muted">{c.sub}</small>
          </div>
        ))}
      </div>

      {/* 5 Interactive Dashboard Charts */}
      <div className="grid g2" style={{ marginBottom: '1.3rem' }}>
        <div className="glass">
          <h3>Monthly Sales Overview (LKR)</h3>
          <p className="muted">Total sales revenue across the last 6 months</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.55} />
                    <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatLKR(v)} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Total Sales"
                  stroke={CHART_COLORS.emerald}
                  fill="url(#salesGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass">
          <h3>Monthly Purchase Overview (LKR)</h3>
          <p className="muted">Total supplier purchases across the last 6 months</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <defs>
                  <linearGradient id="purGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.cyan} stopOpacity={0.5} />
                    <stop offset="95%" stopColor={CHART_COLORS.cyan} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatLKR(v)} />
                <Area
                  type="monotone"
                  dataKey="purchases"
                  name="Total Purchases"
                  stroke={CHART_COLORS.cyan}
                  fill="url(#purGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass">
          <h3>Input VAT vs Output VAT</h3>
          <p className="muted">Monthly comparison of Output VAT and Eligible Input VAT</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatLKR(v)} />
                <Legend />
                <Bar dataKey="outputVat" name="Output VAT" fill={CHART_COLORS.gold} radius={[6, 6, 0, 0]} />
                <Bar dataKey="inputVat" name="Input VAT" fill={CHART_COLORS.emerald} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass">
          <h3>VAT Payment Status</h3>
          <p className="muted">Breakdown of recorded VAT payments &amp; pending liabilities</p>
          <div className="chart-box">
            {paymentStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={4}
                  >
                    {paymentStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatLKR(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                <div>
                  <p style={{ margin: 0 }}>No VAT returns or payments recorded yet.</p>
                  <small className="muted">Record a VAT return or payment to view status distribution.</small>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5th Chart: Monthly VAT Summary */}
      <div className="glass" style={{ marginBottom: '1.3rem' }}>
        <h3>Monthly VAT Summary (Output VAT, Input VAT &amp; Net Payable)</h3>
        <p className="muted">Net VAT Payable = Output VAT − Eligible Input VAT</p>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlySeries}>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatLKR(v)} />
              <Legend />
              <Bar dataKey="outputVat" name="Output VAT" fill={CHART_COLORS.gold} radius={[6, 6, 0, 0]} />
              <Bar dataKey="inputVat" name="Eligible Input VAT" fill={CHART_COLORS.cyan} radius={[6, 6, 0, 0]} />
              <Line
                type="monotone"
                dataKey="vatPayable"
                name="Net VAT Payable"
                stroke={CHART_COLORS.emerald}
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid g2" style={{ marginBottom: '1.3rem' }}>
        {/* Recent Transactions */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.8rem' }}>
            <h3 style={{ margin: 0 }}>Recent Transactions</h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('sales')}
            >
              View Sales
            </button>
          </div>
          {recentTransactions.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Invoice #</th>
                    <th>Party</th>
                    <th>Date</th>
                    <th className="text-right">VAT</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <span className={`badge ${t.kind === 'Sale' ? 'ok' : 'cyan'}`}>
                          {t.kind}
                        </span>
                      </td>
                      <td className="mono">{t.invoiceNumber}</td>
                      <td>{t.party}</td>
                      <td>{t.date}</td>
                      <td className="text-right">{formatLKR(t.vatAmount)}</td>
                      <td className="text-right">
                        <strong>{formatLKR(t.totalAmount)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No sales or purchase transactions recorded yet.</div>
          )}
        </div>

        {/* Recent Company Activities */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.8rem' }}>
            <h3 style={{ margin: 0 }}>Recent Company Activities</h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('companies')}
            >
              Companies
            </button>
          </div>
          {recentActivities.length > 0 ? (
            <ul className="timeline">
              {recentActivities.map((act) => (
                <li key={act.id}>
                  <strong>{act.title}</strong>
                  <div>
                    <small className="muted">
                      {act.meta} • {act.date}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">No recent company activities found.</div>
          )}
        </div>
      </div>

      <div className="grid g3">
        {/* Pending VAT Returns */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.7rem' }}>
            <h3 style={{ margin: 0 }}>Pending VAT Returns</h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('vat-returns')}
            >
              Manage
            </button>
          </div>
          {metrics.pendingReturns.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Period</th>
                    <th>Status</th>
                    <th className="text-right">Payable</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.pendingReturns.slice(0, 5).map((r) => (
                    <tr key={r.id}>
                      <td>{r.companyName || '—'}</td>
                      <td className="mono">{r.vatPeriod}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(r.status)}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="text-right">{formatLKR(r.vatPayable)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">All VAT returns are submitted or settled.</div>
          )}
        </div>

        {/* Upcoming Payment Deadlines */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.7rem' }}>
            <h3 style={{ margin: 0 }}>Upcoming Payment Deadlines</h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('vat-returns')}
            >
              Payments
            </button>
          </div>
          {metrics.upcomingDeadlinesList.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Due Date</th>
                    <th>Countdown</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.upcomingDeadlinesList.slice(0, 5).map((r) => {
                    const diff = daysUntil(r.dueDate);
                    return (
                      <tr key={r.id}>
                        <td>{r.companyName || '—'}</td>
                        <td>{r.dueDate}</td>
                        <td>
                          <span className={`badge ${diff < 0 ? 'bad' : diff <= 7 ? 'warn' : 'cyan'}`}>
                            {diff < 0 ? `${Math.abs(diff)}d overdue` : `${diff}d left`}
                          </span>
                        </td>
                        <td className="text-right">{formatLKR(r.vatPayable)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No upcoming VAT payment deadlines within 45 days.</div>
          )}
        </div>

        {/* Recent Documents */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.7rem' }}>
            <h3 style={{ margin: 0 }}>Recent Documents</h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveModule('reports')}
            >
              All Files
            </button>
          </div>
          {documents.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Category</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.slice(0, 5).map((docItem) => (
                    <tr key={docItem.id}>
                      <td>
                        <strong>{docItem.title || docItem.fileName}</strong>
                        <div>
                          <small className="muted">{docItem.companyName || 'General'}</small>
                        </div>
                      </td>
                      <td>
                        <span className="badge muted">{docItem.category}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setPreviewDoc(docItem)}
                        >
                          Preview
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No documents uploaded to Firebase Storage yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
