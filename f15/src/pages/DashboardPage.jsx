import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Layers,
  Send,
  XCircle,
} from 'lucide-react';
import '../styles/dashboard.css';
import { useForm15 } from '../context/Form15Context';
import { FORM15_MODULES } from '../constants/formModules';
import { formatTimestamp } from '../utils/formatters';
import { downloadForm15Pdf } from '../utils/pdfGenerator';

function toDateObj(ts) {
  if (!ts) return null;
  if (typeof ts?.toDate === 'function') return ts.toDate();
  if (ts instanceof Date) return ts;
  const parsed = new Date(ts);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function classifyApplicationStatus(status = '') {
  const s = String(status).trim().toLowerCase();
  if (s.includes('reject') || s.includes('declin')) return 'rejected';
  if (s === 'completed' || s === 'approved' || s.includes('approv')) return 'approved';
  return 'pending';
}

function statusBadgeVariant(status = '') {
  const bucket = classifyApplicationStatus(status);
  if (bucket === 'approved') return 'ok';
  if (bucket === 'rejected') return 'bad';
  if (String(status).toLowerCase().includes('submitted')) return 'cyan';
  return 'warn';
}

function computeAppProgress(app) {
  const completed = app?.completedSteps || {};
  const doneCount = FORM15_MODULES.filter((m) => Boolean(completed[m.id])).length;
  return Math.round((doneCount / FORM15_MODULES.length) * 100);
}

export default function DashboardPage() {
  const {
    applicationsList,
    applicationId,
    bundle,
    completedCount,
    progressPercent,
    moduleCompletionMap,
    startNewApplication,
    loadApplication,
    goToStep,
    setSavedFilingsOpen,
    addFlash,
  } = useForm15();

  const metrics = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let draftOnly = 0;
    let awaitingPayment = 0;

    applicationsList.forEach((app) => {
      const bucket = classifyApplicationStatus(app.status);
      if (bucket === 'approved') approved += 1;
      else if (bucket === 'rejected') rejected += 1;
      else {
        pending += 1;
        if (String(app.status || '').toLowerCase().includes('submitted')) {
          awaitingPayment += 1;
        } else {
          draftOnly += 1;
        }
      }
    });

    return {
      total: applicationsList.length,
      pending,
      approved,
      rejected,
      draftOnly,
      awaitingPayment,
    };
  }, [applicationsList]);

  const statusBreakdown = useMemo(() => {
    const total = metrics.total || 0;
    const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return [
      {
        key: 'draft',
        label: 'Draft In Progress',
        count: metrics.draftOnly,
        percent: pct(metrics.draftOnly),
        colorClass: 'gold',
        stroke: '#EAB308',
      },
      {
        key: 'submitted',
        label: 'Submitted (Pending Payment)',
        count: metrics.awaitingPayment,
        percent: pct(metrics.awaitingPayment),
        colorClass: 'cyan',
        stroke: '#22D3EE',
      },
      {
        key: 'approved',
        label: 'Approved / Completed',
        count: metrics.approved,
        percent: pct(metrics.approved),
        colorClass: 'emerald',
        stroke: '#10B981',
      },
      {
        key: 'rejected',
        label: 'Rejected',
        count: metrics.rejected,
        percent: pct(metrics.rejected),
        colorClass: 'bad',
        stroke: '#F87171',
      },
    ];
  }, [metrics]);

  const monthlyStats = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        total: 0,
        completed: 0,
      });
    }

    applicationsList.forEach((app) => {
      const dt = toDateObj(app.createdAt) || toDateObj(app.updatedAt) || toDateObj(app.submittedAt);
      if (!dt) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) {
        bucket.total += 1;
        if (classifyApplicationStatus(app.status) === 'approved') {
          bucket.completed += 1;
        }
      }
    });

    const maxVal = Math.max(1, ...months.map((m) => m.total));
    return { months, maxVal };
  }, [applicationsList]);

  const recentApplications = useMemo(() => applicationsList.slice(0, 6), [applicationsList]);

  const recentActivities = useMemo(() => {
    const events = [];

    applicationsList.slice(0, 6).forEach((app) => {
      const label = app.companyName || app.referenceNumber || 'Form 15 Draft';
      const updated = toDateObj(app.updatedAt) || toDateObj(app.createdAt);
      if (updated) {
        events.push({
          id: `app-${app.id}`,
          title: `${label} — ${app.status || 'Draft'}`,
          meta: `Ref: ${app.referenceNumber || app.id} · ${formatTimestamp(updated)}`,
          ts: updated.getTime(),
          appId: app.id,
        });
      }
      const submitted = toDateObj(app.submittedAt);
      if (submitted) {
        events.push({
          id: `sub-${app.id}`,
          title: `Submitted Form 15 for ${label}`,
          meta: `Receipt: ${app.submissionReceiptNumber || 'Recorded'} · ${formatTimestamp(submitted)}`,
          ts: submitted.getTime(),
          appId: app.id,
        });
      }
    });

    (bundle.payments || []).forEach((p) => {
      const dt = toDateObj(p.paidAt || p.createdAt);
      if (dt) {
        events.push({
          id: `pay-${p.id}`,
          title: `Payment Recorded (${p.referenceNumber})`,
          meta: `${p.paymentMethod} · ${formatTimestamp(dt)}`,
          ts: dt.getTime(),
          appId: applicationId,
        });
      }
    });

    (bundle.attachments || []).forEach((att) => {
      const dt = toDateObj(att.uploadedAtIso || att.createdAt);
      if (dt) {
        events.push({
          id: `att-${att.id}`,
          title: `Uploaded ${att.fileName}`,
          meta: `${att.category || 'Attachment'} · ${formatTimestamp(dt)}`,
          ts: dt.getTime(),
          appId: applicationId,
        });
      }
    });

    return events.sort((a, b) => b.ts - a.ts).slice(0, 6);
  }, [applicationsList, bundle.payments, bundle.attachments, applicationId]);

  const activeCompanyName =
    bundle.company?.companyName || bundle.application?.companyName || 'Unsaved Draft Return';

  const handleDownloadPdf = () => {
    try {
      downloadForm15Pdf(bundle);
      addFlash('Form 15 Annual Return PDF downloaded.', 'success');
    } catch (err) {
      addFlash(err?.message || 'Unable to generate Form 15 PDF.', 'error');
    }
  };

  // Donut SVG geometry
  const donutRadius = 48;
  const donutCirc = 2 * Math.PI * donutRadius;
  let donutOffset = 0;

  return (
    <div className="grid" style={{ gap: '1.35rem' }}>
      {/* Welcome Section */}
      <section className="dash-hero reveal" style={{ padding: '1.8rem' }}>
        <div className="row between" style={{ alignItems: 'flex-start', gap: '1.2rem' }}>
          <div style={{ maxWidth: 680 }}>
            <div className="eyebrow">Form 15 Executive Overview</div>
            <h1 className="dash-hero-title">
              Welcome to the <span>Annual Return Dashboard</span>
            </h1>
            <p style={{ margin: 0 }}>
              Monitor Form 15 filings from Cloud Firestore, track active section completion, and
              launch directly into any statutory step for{' '}
              <strong style={{ color: 'var(--text)' }}>{activeCompanyName}</strong>.
            </p>
          </div>

          <div className="row" style={{ gap: '.65rem' }}>
            <button type="button" className="btn btn-gold" onClick={startNewApplication}>
              <FilePlus2 size={16} />
              New Form 15 Return
            </button>
            <button type="button" className="btn btn-green" onClick={() => goToStep(0)}>
              Open Current Form
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* KPI Metrics Row */}
      <div className="grid g4 reveal">
        <div className="glass dash-kpi">
          <div className="dash-kpi-head">
            <small className="muted">Total Applications</small>
            <span className="dash-kpi-icon gold">
              <Layers size={18} />
            </span>
          </div>
          <div className="stat" style={{ color: 'var(--gold)' }}>
            {metrics.total}
            <small>Form 15 filings in Firestore</small>
          </div>
        </div>

        <div className="glass dash-kpi">
          <div className="dash-kpi-head">
            <small className="muted">Pending Applications</small>
            <span className="dash-kpi-icon cyan">
              <Clock size={18} />
            </span>
          </div>
          <div className="stat" style={{ color: 'var(--cyan)' }}>
            {metrics.pending}
            <small>
              {metrics.draftOnly} draft · {metrics.awaitingPayment} awaiting payment
            </small>
          </div>
        </div>

        <div className="glass dash-kpi">
          <div className="dash-kpi-head">
            <small className="muted">Approved Applications</small>
            <span className="dash-kpi-icon emerald">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="stat" style={{ color: 'var(--emerald)' }}>
            {metrics.approved}
            <small>Completed &amp; recorded filings</small>
          </div>
        </div>

        <div className="glass dash-kpi">
          <div className="dash-kpi-head">
            <small className="muted">Rejected Applications</small>
            <span className="dash-kpi-icon bad">
              <XCircle size={18} />
            </span>
          </div>
          <div className="stat" style={{ color: 'var(--bad)' }}>
            {metrics.rejected}
            <small>Returned or rejected records</small>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass dash-card reveal">
        <div className="row between" style={{ marginBottom: '.9rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Quick Actions</h3>
            <small>Jump straight into core Form 15 operations</small>
          </div>
          <span className="badge gold">
            Active: {bundle.application?.referenceNumber || 'New Draft'}
          </span>
        </div>

        <div className="dash-quick-grid">
          <button
            type="button"
            className="btn dash-quick-btn"
            onClick={() => goToStep(0)}
          >
            <FileText size={16} style={{ color: 'var(--gold)' }} />
            <span>Edit Company Details</span>
          </button>

          <button
            type="button"
            className="btn dash-quick-btn"
            onClick={startNewApplication}
          >
            <FilePlus2 size={16} style={{ color: 'var(--emerald)' }} />
            <span>Start New Return</span>
          </button>

          <button
            type="button"
            className="btn dash-quick-btn"
            onClick={() => setSavedFilingsOpen(true)}
          >
            <FolderOpen size={16} style={{ color: 'var(--cyan)' }} />
            <span>Browse All Filings</span>
          </button>

          <button
            type="button"
            className="btn dash-quick-btn"
            onClick={() => goToStep(9)}
          >
            <Send size={16} style={{ color: 'var(--gold)' }} />
            <span>Review &amp; Submit</span>
          </button>

          <button
            type="button"
            className="btn dash-quick-btn"
            onClick={handleDownloadPdf}
          >
            <Download size={16} style={{ color: 'var(--emerald)' }} />
            <span>Export Form 15 PDF</span>
          </button>
        </div>
      </div>

      {/* Status Overview + Monthly Statistics */}
      <div className="grid g2 reveal">
        <div className="glass dash-card">
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Application Status Overview</h3>
              <small>Live distribution across saved Firestore applications</small>
            </div>
            <span className="badge cyan">{metrics.total} Total</span>
          </div>

          {metrics.total === 0 ? (
            <div className="empty-box">
              <h3>No Applications Saved Yet</h3>
              <p style={{ margin: 0 }}>
                Save your first Form 15 draft in Company Details to populate live status metrics.
              </p>
            </div>
          ) : (
            <div className="dash-donut-wrap">
              <div className="dash-donut-ring">
                <svg width="132" height="132" viewBox="0 0 132 132" aria-label="Status Distribution">
                  <circle
                    cx="66"
                    cy="66"
                    r={donutRadius}
                    fill="none"
                    stroke="rgba(148,163,184,0.14)"
                    strokeWidth="14"
                  />
                  {statusBreakdown.map((seg) => {
                    if (seg.count === 0) return null;
                    const len = (seg.count / metrics.total) * donutCirc;
                    const dashArray = `${len} ${donutCirc - len}`;
                    const currentOffset = donutOffset;
                    donutOffset += len;
                    return (
                      <circle
                        key={seg.key}
                        cx="66"
                        cy="66"
                        r={donutRadius}
                        fill="none"
                        stroke={seg.stroke}
                        strokeWidth="14"
                        strokeDasharray={dashArray}
                        strokeDashoffset={-currentOffset}
                        transform="rotate(-90 66 66)"
                      />
                    );
                  })}
                </svg>
                <div className="dash-donut-center">
                  <strong style={{ fontSize: '1.35rem', lineHeight: 1 }}>{metrics.total}</strong>
                  <small style={{ fontSize: '.7rem' }}>Filings</small>
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 200 }}>
                {statusBreakdown.map((item) => (
                  <div key={item.key} className="dash-status-row">
                    <div className="row between" style={{ fontSize: '.84rem' }}>
                      <span>{item.label}</span>
                      <strong>
                        {item.count} ({item.percent}%)
                      </strong>
                    </div>
                    <div className="dash-bar-track">
                      <div
                        className={`dash-bar-fill ${item.colorClass}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="glass dash-card">
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <div className="row" style={{ gap: '.5rem' }}>
              <BarChart3 size={18} style={{ color: 'var(--gold)' }} />
              <div>
                <h3 style={{ margin: 0 }}>Monthly Application Statistics</h3>
                <small>Filings created or updated over the last 6 months</small>
              </div>
            </div>
            <span className="badge gold">6-Month Window</span>
          </div>

          <div className="dash-chart-wrap">
            <svg
              className="dash-chart-svg"
              viewBox="0 0 480 210"
              role="img"
              aria-label="Monthly Form 15 Applications Bar Chart"
            >
              <defs>
                <linearGradient id="dashBarTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EAB308" />
                  <stop offset="100%" stopColor="#CA8A04" stopOpacity="0.65" />
                </linearGradient>
                <linearGradient id="dashBarDone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.7" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = 165 - step * 130;
                return (
                  <line
                    key={step}
                    x1="28"
                    y1={y}
                    x2="465"
                    y2={y}
                    stroke="rgba(148,163,184,0.14)"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {monthlyStats.months.map((m, idx) => {
                const slotWidth = 72;
                const xBase = 36 + idx * slotWidth;
                const totalHeight = Math.round((m.total / monthlyStats.maxVal) * 125);
                const doneHeight = Math.round((m.completed / monthlyStats.maxVal) * 125);

                return (
                  <g key={m.key}>
                    <rect
                      x={xBase}
                      y={165 - totalHeight}
                      width="20"
                      height={Math.max(totalHeight, m.total > 0 ? 4 : 0)}
                      rx="5"
                      fill="url(#dashBarTotal)"
                    >
                      <title>{`${m.label}: ${m.total} total`}</title>
                    </rect>
                    <rect
                      x={xBase + 24}
                      y={165 - doneHeight}
                      width="20"
                      height={Math.max(doneHeight, m.completed > 0 ? 4 : 0)}
                      rx="5"
                      fill="url(#dashBarDone)"
                    >
                      <title>{`${m.label}: ${m.completed} completed`}</title>
                    </rect>
                    <text
                      x={xBase + 22}
                      y="186"
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="11"
                    >
                      {m.label}
                    </text>
                    {m.total > 0 && (
                      <text
                        x={xBase + 10}
                        y={159 - totalHeight}
                        textAnchor="middle"
                        fill="#EAB308"
                        fontSize="10"
                        fontWeight="700"
                      >
                        {m.total}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="row" style={{ gap: '1.2rem', fontSize: '.78rem', marginTop: '.25rem' }}>
            <span className="row" style={{ gap: '.4rem' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: 'var(--gold)',
                  display: 'inline-block',
                }}
              />
              Total Applications
            </span>
            <span className="row" style={{ gap: '.4rem' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: 'var(--emerald)',
                  display: 'inline-block',
                }}
              />
              Completed / Approved
            </span>
          </div>
        </div>
      </div>

      {/* Active Application Progress */}
      <div className="glass dash-card reveal">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Current Application Progress — {activeCompanyName}</h3>
            <small>
              {completedCount} of {FORM15_MODULES.length} Form 15 modules validated &amp; complete
            </small>
          </div>
          <span className="badge ok">{progressPercent}% Complete</span>
        </div>

        <div className="progress" style={{ height: 9 }}>
          <div style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="dash-section-chips">
          {FORM15_MODULES.map((mod, idx) => {
            const done = Boolean(moduleCompletionMap[mod.id]);
            return (
              <button
                key={mod.id}
                type="button"
                className={`dash-section-chip ${done ? 'done' : ''}`}
                onClick={() => goToStep(idx)}
              >
                <span>
                  {mod.step}. {mod.shortTitle}
                </span>
                <span>{done ? '✓' : '→'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Applications & Recent Activities */}
      <div className="grid g2 reveal">
        <div className="glass dash-card">
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>Recent Applications</h3>
              <small>Latest Form 15 returns stored in Firestore</small>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSavedFilingsOpen(true)}
            >
              Manage All
            </button>
          </div>

          {recentApplications.length === 0 ? (
            <div className="empty-box">
              <h3>No Recent Applications</h3>
              <p style={{ margin: 0 }}>
                Create or save a Form 15 return to see recent applications listed here.
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Ref No.</th>
                    <th>Progress</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApplications.map((app) => {
                    const pct =
                      app.id === applicationId ? progressPercent : computeAppProgress(app);
                    return (
                      <tr key={app.id}>
                        <td>
                          <strong>{app.companyName || 'Untitled Company'}</strong>
                          <div>
                            <small>{app.registrationNumber || 'No Reg. No.'}</small>
                          </div>
                        </td>
                        <td>{app.referenceNumber || app.id}</td>
                        <td>{pct}%</td>
                        <td>
                          <span className={`badge ${statusBadgeVariant(app.status)}`}>
                            {app.status || 'Draft'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-gold"
                            onClick={() => loadApplication(app.id, 0)}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass dash-card">
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <div className="row" style={{ gap: '.5rem' }}>
              <Activity size={18} style={{ color: 'var(--emerald)' }} />
              <div>
                <h3 style={{ margin: 0 }}>Recent Activities</h3>
                <small>Real audit events from Firestore filings &amp; records</small>
              </div>
            </div>
          </div>

          {recentActivities.length === 0 ? (
            <div className="empty-box">
              <h3>No Activity Recorded Yet</h3>
              <p style={{ margin: 0 }}>
                Saving drafts, uploading documents, or recording payments will appear here.
              </p>
            </div>
          ) : (
            <ul className="timeline" style={{ marginBottom: 0 }}>
              {recentActivities.map((ev) => (
                <li key={ev.id}>
                  <strong style={{ display: 'block', fontSize: '.92rem' }}>{ev.title}</strong>
                  <small>{ev.meta}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
