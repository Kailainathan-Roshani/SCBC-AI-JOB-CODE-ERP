import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FilePlus2,
  Clock,
  CheckCircle2,
  Award,
  AlertOctagon,
  CreditCard,
  AlertCircle,
  UserPlus,
  ShieldCheck,
  Upload,
  BarChart3,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Calendar,
  TrendingUp,
  Coins,
  FolderLock,
  ClipboardCheck,
  Loader2,
  Activity,
} from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  formatDate,
  formatDateTime,
  formatCurrency,
  toDateValue,
} from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import HistoryList from '../../components/common/HistoryList';
import Modal from '../../components/modals/Modal';

const PENDING_APP_STATUSES = ['Draft', 'Pending Verification', 'Documents Requested', 'Under Review'];
const APPROVED_APP_STATUSES = ['Approved', 'Issued'];
const ACTIVE_GUARANTEE_STATUSES = ['Active', 'Extended', 'Renewed'];

const getFormattedToday = () =>
  new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

const getLastSixMonthBuckets = () => {
  const now = new Date();
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    buckets.push({ key, label, year: d.getFullYear() });
  }
  return buckets;
};

const computeThirtyDayTrend = (records, dateGetter) => {
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  let current = 0;
  let previous = 0;

  records.forEach((item) => {
    const d = toDateValue(dateGetter(item));
    if (!d) return;
    const diff = now - d.getTime();
    if (diff >= 0 && diff <= thirtyDaysMs) current += 1;
    else if (diff > thirtyDaysMs && diff <= thirtyDaysMs * 2) previous += 1;
  });

  if (previous === 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return {
    pct,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
    label: `${pct > 0 ? '+' : ''}${pct}% vs prior 30d`,
  };
};

const isGuaranteeExpired = (g, todayIso) =>
  g.status === 'Expired' ||
  (Boolean(g.expiryDate) && g.expiryDate < todayIso && g.status !== 'Cancelled');

export default function DashboardPage() {
  const navigate = useNavigate();
  const { activeOperator, companySettings, systemSettings, firestoreError } = useApp();

  const { data: customers, loading: lCust, error: eCust } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: applications, loading: lApps, error: eApps } = useCollection(COLLECTIONS.APPLICATIONS);
  const { data: guarantors } = useCollection(COLLECTIONS.GUARANTORS);
  const { data: documents, loading: lDocs } = useCollection(COLLECTIONS.DOCUMENTS);
  const { data: verifications } = useCollection(COLLECTIONS.VERIFICATIONS);
  const { data: guarantees, loading: lGuar, error: eGuar } = useCollection(COLLECTIONS.GUARANTEES);
  const { data: payments, loading: lPay, error: ePay } = useCollection(COLLECTIONS.PAYMENTS);
  const { data: employees } = useCollection(COLLECTIONS.EMPLOYEES);
  const { data: users } = useCollection(COLLECTIONS.USERS);
  const { data: notifications } = useCollection(COLLECTIONS.NOTIFICATIONS);
  const { data: activityLogs } = useCollection(COLLECTIONS.ACTIVITY_LOGS);

  const [viewingApp, setViewingApp] = useState(null);

  const isLoading = lCust || lApps || lDocs || lGuar || lPay;
  const collectionError = eCust || eApps || eGuar || ePay || firestoreError;
  const currency = systemSettings.currency || 'USD';

  const metrics = useMemo(() => {
    const todayIso = new Date().toISOString().split('T')[0];

    const pendingApps = applications.filter((a) => PENDING_APP_STATUSES.includes(a.status));
    const approvedApps = applications.filter((a) => APPROVED_APP_STATUSES.includes(a.status));
    const rejectedApps = applications.filter((a) => a.status === 'Rejected');

    const activeGuarantees = guarantees.filter(
      (g) => ACTIVE_GUARANTEE_STATUSES.includes(g.status) && !isGuaranteeExpired(g, todayIso)
    );
    const expiredGuarantees = guarantees.filter((g) => isGuaranteeExpired(g, todayIso));

    const outstandingPayments = payments.filter(
      (p) =>
        p.status === 'Pending' ||
        p.status === 'Partial' ||
        Number(p.outstandingAmount || 0) > 0
    );

    const totalGuaranteeAmount = guarantees.reduce((sum, g) => sum + (Number(g.amount) || 0), 0);
    const totalPaymentsReceived = payments
      .filter((p) => p.status === 'Completed' || p.status === 'Partial')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalOutstandingAmount = payments.reduce(
      (sum, p) => sum + (Number(p.outstandingAmount) || 0),
      0
    );

    return {
      totalCustomers: customers.length,
      totalApplications: applications.length,
      pendingApplications: pendingApps.length,
      approvedApplications: approvedApps.length,
      rejectedApplications: rejectedApps.length,
      activeGuarantees: activeGuarantees.length,
      expiredGuarantees: expiredGuarantees.length,
      totalPaymentsCount: payments.length,
      outstandingPaymentsCount: outstandingPayments.length,
      totalGuaranteeAmount,
      totalPaymentsReceived,
      totalOutstandingAmount,
      customerTrend: computeThirtyDayTrend(customers, (c) => c.createdAt),
      applicationTrend: computeThirtyDayTrend(applications, (a) => a.applicationDate || a.createdAt),
      paymentTrend: computeThirtyDayTrend(payments, (p) => p.paymentDate || p.createdAt),
    };
  }, [customers, applications, guarantees, payments]);

  const monthlyAnalytics = useMemo(() => {
    const buckets = getLastSixMonthBuckets();
    const appData = buckets.map((b) => {
      const monthApps = applications.filter((a) => {
        const d = toDateValue(a.applicationDate || a.createdAt);
        if (!d) return false;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return key === b.key;
      });
      const approved = monthApps.filter((a) => APPROVED_APP_STATUSES.includes(a.status)).length;
      return {
        ...b,
        total: monthApps.length,
        approved,
      };
    });

    const paymentData = buckets.map((b) => {
      const monthPays = payments.filter((p) => {
        const d = toDateValue(p.paymentDate || p.createdAt);
        if (!d) return false;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return key === b.key;
      });
      const amount = monthPays
        .filter((p) => p.status === 'Completed' || p.status === 'Partial')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      return {
        ...b,
        count: monthPays.length,
        amount,
      };
    });

    const maxApps = Math.max(1, ...appData.map((m) => m.total));
    const maxPayAmt = Math.max(1, ...paymentData.map((m) => m.amount));

    return { appData, paymentData, maxApps, maxPayAmt };
  }, [applications, payments]);

  const statusDistribution = useMemo(() => {
    const statuses = [
      'Pending Verification',
      'Under Review',
      'Documents Requested',
      'Approved',
      'Issued',
      'Rejected',
      'Draft',
    ];
    const total = Math.max(1, applications.length);
    return statuses.map((status) => {
      const count = applications.filter((a) => a.status === status).length;
      return {
        status,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [applications]);

  const donutSegments = useMemo(() => {
    const approved = metrics.approvedApplications;
    const pending = metrics.pendingApplications;
    const rejected = metrics.rejectedApplications;
    const total = approved + pending + rejected;
    if (total === 0) {
      return { total: 0, approvedPct: 0, pendingPct: 0, rejectedPct: 0 };
    }
    return {
      total,
      approvedPct: (approved / total) * 100,
      pendingPct: (pending / total) * 100,
      rejectedPct: (rejected / total) * 100,
    };
  }, [metrics]);

  const recentActivities = useMemo(() => {
    const items = [];

    customers.forEach((c) => {
      const d = toDateValue(c.createdAt);
      items.push({
        id: `cus-${c.id}`,
        type: 'Customer Registration',
        title: c.fullName || c.customerCode,
        subtitle: c.customerCode || 'New Client',
        status: c.status || 'Active',
        timestamp: d ? d.getTime() : 0,
        dateVal: c.createdAt,
        icon: UserPlus,
      });
    });

    applications.forEach((a) => {
      const d = toDateValue(a.createdAt || a.applicationDate);
      items.push({
        id: `app-${a.id}`,
        type: 'Guarantee Application',
        title: `${a.applicationNo || 'Application'} — ${a.customerName || ''}`,
        subtitle: `${a.guaranteeType || 'Guarantee'} (${formatCurrency(a.guaranteeAmount, currency)})`,
        status: a.status || 'Pending Verification',
        timestamp: d ? d.getTime() : 0,
        dateVal: a.createdAt || a.applicationDate,
        icon: FilePlus2,
      });
    });

    verifications.forEach((v) => {
      const d = toDateValue(v.createdAt);
      items.push({
        id: `ver-${v.id}`,
        type: `Application ${v.decision || 'Verification'}`,
        title: `${v.applicationNo || ''} — ${v.customerName || ''}`,
        subtitle: v.verifiedBy ? `Verified by ${v.verifiedBy}` : 'Verification decision',
        status: v.decision || 'In Progress',
        timestamp: d ? d.getTime() : 0,
        dateVal: v.createdAt,
        icon: ClipboardCheck,
      });
    });

    payments.forEach((p) => {
      const d = toDateValue(p.createdAt || p.paymentDate);
      items.push({
        id: `pay-${p.id}`,
        type: 'Payment Transaction',
        title: `${p.referenceNo || 'Payment'} — ${p.customerName || ''}`,
        subtitle: `${formatCurrency(p.amount, currency)} via ${p.method || 'Transfer'}`,
        status: p.status || 'Completed',
        timestamp: d ? d.getTime() : 0,
        dateVal: p.createdAt || p.paymentDate,
        icon: CreditCard,
      });
    });

    documents.forEach((doc) => {
      const d = toDateValue(doc.createdAt);
      items.push({
        id: `doc-${doc.id}`,
        type: 'Document Upload',
        title: doc.title || doc.fileName || 'Document',
        subtitle: `${doc.category || 'File'}${doc.customerName ? ` • ${doc.customerName}` : ''}`,
        status: 'Verified',
        timestamp: d ? d.getTime() : 0,
        dateVal: doc.createdAt,
        icon: FolderLock,
      });
    });

    if (items.length === 0 && activityLogs.length > 0) {
      activityLogs.slice(0, 8).forEach((log) => {
        const d = toDateValue(log.createdAt);
        items.push({
          id: `log-${log.id}`,
          type: log.module || 'System',
          title: log.action || 'Activity',
          subtitle: log.details || log.actor || 'System Operator',
          status: 'Completed',
          timestamp: d ? d.getTime() : 0,
          dateVal: log.createdAt,
          icon: Activity,
        });
      });
    }

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 10);
  }, [customers, applications, verifications, payments, documents, activityLogs, currency]);

  const recentApplications = useMemo(
    () => applications.slice(0, 8),
    [applications]
  );

  const kpiCards = [
    {
      label: 'Total Customers',
      value: metrics.totalCustomers,
      icon: Users,
      color: 'var(--cyan)',
      trend: metrics.customerTrend,
      sub: `${guarantors.length} registered guarantors`,
      route: '/customers',
    },
    {
      label: 'Total Applications',
      value: metrics.totalApplications,
      icon: FilePlus2,
      color: 'var(--text)',
      trend: metrics.applicationTrend,
      sub: `${verifications.length} verification logs`,
      route: '/applications',
    },
    {
      label: 'Pending Applications',
      value: metrics.pendingApplications,
      icon: Clock,
      color: '#FBBF24',
      trend: null,
      sub: 'Awaiting review or documents',
      route: '/verifications',
    },
    {
      label: 'Approved Applications',
      value: metrics.approvedApplications,
      icon: CheckCircle2,
      color: 'var(--emerald)',
      trend: null,
      sub: `${metrics.rejectedApplications} rejected`,
      route: '/applications',
    },
    {
      label: 'Active Guarantees',
      value: metrics.activeGuarantees,
      icon: Award,
      color: 'var(--gold)',
      trend: null,
      sub: formatCurrency(metrics.totalGuaranteeAmount, currency),
      route: '/guarantees',
    },
    {
      label: 'Expired Guarantees',
      value: metrics.expiredGuarantees,
      icon: AlertOctagon,
      color: 'var(--bad)',
      trend: null,
      sub: 'Requires renewal or closure',
      route: '/guarantees',
    },
    {
      label: 'Total Payments',
      value: metrics.totalPaymentsCount,
      icon: CreditCard,
      color: 'var(--emerald)',
      trend: metrics.paymentTrend,
      sub: formatCurrency(metrics.totalPaymentsReceived, currency),
      route: '/payments',
    },
    {
      label: 'Outstanding Payments',
      value: metrics.outstandingPaymentsCount,
      icon: AlertCircle,
      color: '#FBBF24',
      trend: null,
      sub: formatCurrency(metrics.totalOutstandingAmount, currency),
      route: '/payments',
    },
  ];

  const quickActions = [
    {
      label: 'Add Customer',
      desc: 'Register new client entity',
      icon: UserPlus,
      route: '/customers',
    },
    {
      label: 'Create Application',
      desc: 'Launch guarantee wizard',
      icon: FilePlus2,
      route: '/applications',
    },
    {
      label: 'Add Guarantor',
      desc: 'Record guarantor profile',
      icon: ShieldCheck,
      route: '/guarantors',
    },
    {
      label: 'Record Payment',
      desc: 'Log fee & issue receipt',
      icon: CreditCard,
      route: '/payments',
    },
    {
      label: 'Upload Document',
      desc: 'Store KYC & agreements',
      icon: Upload,
      route: '/documents',
    },
    {
      label: 'View Reports',
      desc: 'Export PDF & CSV data',
      icon: BarChart3,
      route: '/reports',
    },
  ];

  const todayFormatted = useMemo(() => getFormattedToday(), []);
  const unreadAlerts = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="dashboard-page reveal">
      <PageHeader
        breadcrumbs={['Executive Overview', 'Dashboard']}
        title="Executive Operations Dashboard"
        subtitle={`Real-time corporate telemetry across ${customers.length} customers, ${guarantees.length} guarantees, ${employees.length} employees, and ${users.length} active system operators.`}
      />

      {/* A. Dashboard Header */}
      <section className="dashboard-header" style={{ padding: '1.4rem 1.6rem' }}>
        <div className="dashboard-header-meta">
          <div className="dashboard-welcome-row">
            <span className="badge gold">
              {(companySettings.companyName || 'CTFG Guarantee Limited').toUpperCase()}
            </span>
            <span className="dashboard-date-pill">
              <Calendar size={13} />
              <span>{todayFormatted}</span>
            </span>
            {unreadAlerts > 0 && (
              <span
                className="badge warn"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate('/notifications')}
              >
                {unreadAlerts} Unread Alert{unreadAlerts === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.35rem' }}>
            Welcome back, {activeOperator?.fullName || 'Operations Console'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            Live guarantee underwriting, active financial exposure, treasury collections, and compliance
            verification synchronized directly from Cloud Firestore.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/reports')}
          >
            <BarChart3 size={16} />
            <span>Financial Reports</span>
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => navigate('/applications')}
          >
            <FilePlus2 size={16} />
            <span>New Application</span>
          </button>
        </div>
      </section>

      {collectionError && (
        <div className="notice">
          <strong>Firestore Connection Notice:</strong> {collectionError}
        </div>
      )}

      {/* B. KPI Summary Cards */}
      <section style={{ padding: 0 }}>
        {isLoading ? (
          <div className="glass ctfg-empty">
            <Loader2 size={28} className="spin" color="#22D3EE" />
            <small>Loading live KPI metrics from Cloud Firestore...</small>
          </div>
        ) : (
          <div className="dashboard-kpi-grid">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="glass dashboard-kpi-card"
                  onClick={() => navigate(card.route)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') navigate(card.route);
                  }}
                >
                  <div className="dashboard-kpi-top">
                    <div>
                      <div className="dashboard-kpi-label">{card.label}</div>
                      <div className="dashboard-kpi-value mono" style={{ color: card.color }}>
                        {card.value}
                      </div>
                    </div>
                    <div className="card-icon" style={{ marginBottom: 0 }}>
                      <Icon size={19} />
                    </div>
                  </div>
                  <div className="dashboard-kpi-foot">
                    <span className="mono">{card.sub}</span>
                    {card.trend && (
                      <span className={`dashboard-trend ${card.trend.direction}`}>
                        {card.trend.direction === 'up' && <ArrowUpRight size={13} />}
                        {card.trend.direction === 'down' && <ArrowDownRight size={13} />}
                        {card.trend.direction === 'flat' && <Minus size={13} />}
                        <span>{card.trend.label}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* G. Quick Actions */}
      <section style={{ padding: 0 }}>
        <div className="row between" style={{ marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0 }}>Quick Actions</h3>
          <small>Direct module shortcuts</small>
        </div>
        <div className="dashboard-quick-actions">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                className="dashboard-quick-btn"
                onClick={() => navigate(act.route)}
              >
                <div className="card-icon" style={{ width: 36, height: 36, marginBottom: 0 }}>
                  <Icon size={17} />
                </div>
                <span>{act.label}</span>
                <small>{act.desc}</small>
              </button>
            );
          })}
        </div>
      </section>

      {/* C. Application Analytics */}
      <section className="dashboard-chart-section" style={{ padding: 0 }}>
        {/* Monthly Applications & Approval Trends */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '0.65rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Monthly Applications & Trends</h3>
              <small>6-month submission volume vs approvals from Firestore records</small>
            </div>
            <div className="row" style={{ gap: '0.75rem', fontSize: '0.75rem' }}>
              <span className="row" style={{ gap: 5 }}>
                <span className="dashboard-legend-dot" style={{ background: 'var(--cyan)' }} />
                <span>Submitted</span>
              </span>
              <span className="row" style={{ gap: 5 }}>
                <span className="dashboard-legend-dot" style={{ background: 'var(--emerald)' }} />
                <span>Approved</span>
              </span>
            </div>
          </div>

          {applications.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No Application Analytics Yet"
              description="Monthly submission trends will render automatically once applications are recorded."
            />
          ) : (
            <div className="dashboard-chart-bars">
              {monthlyAnalytics.appData.map((m) => {
                const totalHeight = m.total > 0 ? Math.max(8, Math.round((m.total / monthlyAnalytics.maxApps) * 140)) : 4;
                const appHeight = m.approved > 0 ? Math.max(8, Math.round((m.approved / monthlyAnalytics.maxApps) * 140)) : 4;
                return (
                  <div key={m.key} className="dashboard-bar-col" title={`${m.label}: ${m.total} total, ${m.approved} approved`}>
                    <small className="mono" style={{ fontSize: '0.72rem' }}>
                      {m.total}
                    </small>
                    <div className="dashboard-bar-stack">
                      <div className="dashboard-bar-fill" style={{ height: `${totalHeight}px` }} />
                      <div className="dashboard-bar-fill approved" style={{ height: `${appHeight}px` }} />
                    </div>
                    <small style={{ fontSize: '0.74rem' }}>{m.label}</small>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Approved vs Pending vs Rejected + Status Distribution */}
        <div className="glass">
          <h3 style={{ margin: '0 0 0.25rem' }}>Application Status Distribution</h3>
          <small>Approved vs Pending vs Rejected breakdown</small>

          {applications.length === 0 ? (
            <EmptyState
              icon={FilePlus2}
              title="No Status Distribution Yet"
              description="Create applications to view live approval and pipeline ratios."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.9rem' }}>
              <div className="dashboard-donut-wrap">
                <svg width="118" height="118" viewBox="0 0 42 42" aria-label="Application status donut chart">
                  <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="rgba(148,163,184,0.16)" strokeWidth="5" />
                  {donutSegments.approvedPct > 0 && (
                    <circle
                      cx="21"
                      cy="21"
                      r="15.915"
                      fill="transparent"
                      stroke="#10B981"
                      strokeWidth="5"
                      strokeDasharray={`${donutSegments.approvedPct} ${100 - donutSegments.approvedPct}`}
                      strokeDashoffset="25"
                    />
                  )}
                  {donutSegments.pendingPct > 0 && (
                    <circle
                      cx="21"
                      cy="21"
                      r="15.915"
                      fill="transparent"
                      stroke="#EAB308"
                      strokeWidth="5"
                      strokeDasharray={`${donutSegments.pendingPct} ${100 - donutSegments.pendingPct}`}
                      strokeDashoffset={String(25 - donutSegments.approvedPct)}
                    />
                  )}
                  {donutSegments.rejectedPct > 0 && (
                    <circle
                      cx="21"
                      cy="21"
                      r="15.915"
                      fill="transparent"
                      stroke="#F87171"
                      strokeWidth="5"
                      strokeDasharray={`${donutSegments.rejectedPct} ${100 - donutSegments.rejectedPct}`}
                      strokeDashoffset={String(25 - donutSegments.approvedPct - donutSegments.pendingPct)}
                    />
                  )}
                  <text
                    x="21"
                    y="22.5"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="7"
                    fontWeight="800"
                  >
                    {applications.length}
                  </text>
                </svg>

                <div className="dashboard-donut-legend">
                  <div className="dashboard-legend-row">
                    <span className="row" style={{ gap: 7 }}>
                      <span className="dashboard-legend-dot" style={{ background: 'var(--emerald)' }} />
                      <span>Approved / Issued</span>
                    </span>
                    <strong className="mono">{metrics.approvedApplications}</strong>
                  </div>
                  <div className="dashboard-legend-row">
                    <span className="row" style={{ gap: 7 }}>
                      <span className="dashboard-legend-dot" style={{ background: 'var(--gold)' }} />
                      <span>Pending Pipeline</span>
                    </span>
                    <strong className="mono">{metrics.pendingApplications}</strong>
                  </div>
                  <div className="dashboard-legend-row">
                    <span className="row" style={{ gap: 7 }}>
                      <span className="dashboard-legend-dot" style={{ background: 'var(--bad)' }} />
                      <span>Rejected</span>
                    </span>
                    <strong className="mono">{metrics.rejectedApplications}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {statusDistribution
                  .filter((item) => item.count > 0)
                  .map((item) => (
                    <div key={item.status}>
                      <div className="row between" style={{ fontSize: '0.78rem', marginBottom: 3 }}>
                        <span style={{ color: 'var(--muted)' }}>{item.status}</span>
                        <span className="mono">
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <div className="progress">
                        <div style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* D. Financial Overview */}
      <section className="dashboard-financial-overview" style={{ padding: 0 }}>
        <div className="glass">
          <div className="row between" style={{ marginBottom: '0.9rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Financial Overview</h3>
              <small>Live guarantee portfolio exposure & treasury collections</small>
            </div>
            <Coins size={20} color="var(--gold)" />
          </div>

          <div className="dashboard-fin-cards">
            <div className="dashboard-fin-metric">
              <div>
                <small>Total Guarantee Amount</small>
                <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--gold)' }}>
                  {formatCurrency(metrics.totalGuaranteeAmount, currency)}
                </div>
              </div>
              <span className="badge gold">{guarantees.length} Facilities</span>
            </div>

            <div className="dashboard-fin-metric">
              <div>
                <small>Total Payments Received</small>
                <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--emerald)' }}>
                  {formatCurrency(metrics.totalPaymentsReceived, currency)}
                </div>
              </div>
              <span className="badge ok">{payments.length} Records</span>
            </div>

            <div className="dashboard-fin-metric">
              <div>
                <small>Outstanding Payment Amount</small>
                <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FBBF24' }}>
                  {formatCurrency(metrics.totalOutstandingAmount, currency)}
                </div>
              </div>
              <span className="badge warn">{metrics.outstandingPaymentsCount} Open</span>
            </div>
          </div>
        </div>

        <div className="glass">
          <div className="row between" style={{ marginBottom: '0.65rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Monthly Payment Overview</h3>
              <small>Collected payment volume across the last 6 months ({currency})</small>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => navigate('/payments')}>
              Manage Payments
            </button>
          </div>

          {payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No Payment History Yet"
              description="Record guarantee fee payments to populate the monthly treasury overview."
            />
          ) : (
            <div className="dashboard-chart-bars">
              {monthlyAnalytics.paymentData.map((m) => {
                const barHeight =
                  m.amount > 0
                    ? Math.max(10, Math.round((m.amount / monthlyAnalytics.maxPayAmt) * 140))
                    : 4;
                return (
                  <div
                    key={m.key}
                    className="dashboard-bar-col"
                    title={`${m.label}: ${formatCurrency(m.amount, currency)} (${m.count} payments)`}
                  >
                    <small className="mono" style={{ fontSize: '0.7rem', color: 'var(--gold)' }}>
                      {m.count}
                    </small>
                    <div className="dashboard-bar-stack">
                      <div className="dashboard-bar-fill gold" style={{ height: `${barHeight}px` }} />
                    </div>
                    <small style={{ fontSize: '0.74rem' }}>{m.label}</small>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* F. Recent Applications Table & E. Recent Activities */}
      <section className="dashboard-bottom-grid" style={{ padding: 0 }}>
        {/* Recent Applications Table */}
        <div className="glass dashboard-recent-table">
          <div className="dashboard-card-head">
            <div>
              <h3 style={{ margin: 0 }}>Recent Applications</h3>
              <small>Latest guarantee applications submitted to Cloud Firestore</small>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => navigate('/applications')}>
              View All Applications
            </button>
          </div>

          {recentApplications.length === 0 ? (
            <EmptyState
              icon={FilePlus2}
              title="No Applications Recorded Yet"
              description="New guarantee applications will appear here in real time."
              actionLabel="Create Application"
              onAction={() => navigate('/applications')}
            />
          ) : (
            <div className="table-wrap">
              <table className="ctfg-table">
                <thead>
                  <tr>
                    <th>Application ID</th>
                    <th>Customer Name</th>
                    <th>Guarantee Type</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApplications.map((app) => (
                    <tr key={app.id}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--gold)' }}>
                        {app.applicationNo || app.id}
                      </td>
                      <td>{app.customerName || '—'}</td>
                      <td>{app.guaranteeType || '—'}</td>
                      <td className="mono" style={{ color: 'var(--emerald)' }}>
                        {formatCurrency(app.guaranteeAmount, currency)}
                      </td>
                      <td className="mono">{formatDate(app.applicationDate || app.createdAt)}</td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setViewingApp(app)}
                          title="View Application Details"
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* E. Recent Activities */}
        <div className="glass">
          <div className="row between" style={{ marginBottom: '0.85rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Recent Activities</h3>
              <small>Live events across customers, applications, payments & documents</small>
            </div>
            <span className="badge cyan">{recentActivities.length} Events</span>
          </div>

          {recentActivities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No Recent Activities"
              description="Customer registrations, applications, approvals, payments, and document uploads will appear here automatically."
            />
          ) : (
            <div className="dashboard-activity-list">
              {recentActivities.map((act) => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className="dashboard-activity-item">
                    <div className="row" style={{ gap: '0.7rem', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <div className="dashboard-activity-icon">
                        <Icon size={16} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--cyan)', fontWeight: 600 }}>
                          {act.type}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text)' }}>
                          {act.title}
                        </div>
                        <small>{act.subtitle}</small>
                        <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: 2 }}>
                          {formatDateTime(act.dateVal)}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={act.status} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Application Detail Modal */}
      <Modal
        open={Boolean(viewingApp)}
        onClose={() => setViewingApp(null)}
        title={`Application ${viewingApp?.applicationNo || ''}`}
        subtitle={`Applicant: ${viewingApp?.customerName || ''}`}
        size="lg"
      >
        {viewingApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div className="ctfg-detail-grid">
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Type</div>
                <div className="ctfg-detail-val">{viewingApp.guaranteeType || '—'}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Status</div>
                <div className="ctfg-detail-val">
                  <StatusBadge status={viewingApp.status} />
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Guarantee Amount</div>
                <div className="ctfg-detail-val mono" style={{ color: 'var(--emerald)' }}>
                  {formatCurrency(viewingApp.guaranteeAmount, currency)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Application / Expiry Date</div>
                <div className="ctfg-detail-val mono">
                  {formatDate(viewingApp.applicationDate)} → {formatDate(viewingApp.expiryDate)}
                </div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Applicant NIC / Reg</div>
                <div className="ctfg-detail-val mono">{viewingApp.applicantNicOrReg || '—'}</div>
              </div>
              <div className="ctfg-detail-box">
                <div className="ctfg-detail-label">Beneficiary</div>
                <div className="ctfg-detail-val">{viewingApp.beneficiaryName || '—'}</div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '0.4rem' }}>Application History</h3>
              <HistoryList entries={viewingApp.history || []} />
            </div>

            <div className="ctfg-form-actions">
              <button type="button" className="btn" onClick={() => setViewingApp(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => {
                  setViewingApp(null);
                  navigate('/applications');
                }}
              >
                Open in Applications Module
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
