import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  FileCheck2,
  CalendarClock,
  Clock,
  CheckCircle2,
  CheckSquare,
  Plus,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import { COLLECTIONS } from '../../firebase/firestore';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import { APPROVAL_STATUSES } from '../../services/resolutionService';
import { MEETING_STATUSES } from '../../services/meetingService';
import { formatDate, formatDateTime, getTodayIso, toJsDate } from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';
import './DashboardPage.css';

function buildLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    months.push({ key, label, count: 0 });
  }
  return months;
}

export function DashboardPage() {
  const { settings } = useSystemSettings();
  const todayStr = getTodayIso();

  const { data: companies, error: compErr } = useRealtimeCollection(COLLECTIONS.COMPANIES);
  const { data: appointedCompanies } = useRealtimeCollection(COLLECTIONS.APPOINTED_COMPANIES);
  const { data: resolutions } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);
  const { data: documents } = useRealtimeCollection(COLLECTIONS.DOCUMENTS);
  const { data: actionItems } = useRealtimeCollection(COLLECTIONS.ACTION_ITEMS);
  const { data: coordinationTasks } = useRealtimeCollection(COLLECTIONS.COORDINATION_TASKS);
  const { data: approvals } = useRealtimeCollection(COLLECTIONS.RESOLUTION_APPROVALS);
  const { data: activities } = useRealtimeCollection(COLLECTIONS.ACTIVITY_LOGS, {
    maxResults: 100,
  });

  const stats = useMemo(() => {
    const upcomingMeetings = meetings
      .filter((m) => m.status === 'Scheduled' && m.meetingDate >= todayStr)
      .sort((a, b) => (a.meetingDate || '').localeCompare(b.meetingDate || ''));

    const pendingResolutions = resolutions.filter((r) =>
      ['Pending', 'Under Review'].includes(r.approvalStatus) || r.resolutionStatus === 'Draft'
    ).length;

    const completedResolutions = resolutions.filter(
      (r) => r.resolutionStatus === 'Completed' || r.approvalStatus === 'Completed' || r.approvalStatus === 'Approved'
    ).length;

    const pendingActions = actionItems.filter((a) => a.status !== 'Completed');

    return {
      totalAppointed: appointedCompanies.length,
      totalResolutions: resolutions.length,
      totalMeetings: meetings.length,
      upcomingMeetingsCount: upcomingMeetings.length,
      upcomingMeetingsList: upcomingMeetings.slice(0, 5),
      pendingResolutions,
      completedResolutions,
      pendingActionsCount: pendingActions.length,
      pendingActionsList: pendingActions.slice(0, 5),
    };
  }, [appointedCompanies, resolutions, meetings, actionItems, todayStr]);

  const monthlyMeetings = useMemo(() => {
    const buckets = buildLastSixMonths();
    for (const m of meetings) {
      const ym = String(m.meetingDate || '').slice(0, 7);
      const bucket = buckets.find((b) => b.key === ym);
      if (bucket) bucket.count += 1;
    }
    const max = Math.max(1, ...buckets.map((b) => b.count));
    return buckets.map((b) => ({ ...b, pct: Math.round((b.count / max) * 100) }));
  }, [meetings]);

  const monthlyActivities = useMemo(() => {
    const buckets = buildLastSixMonths();
    for (const act of activities) {
      const d = toJsDate(act.createdAt);
      if (!d) continue;
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = buckets.find((b) => b.key === ym);
      if (bucket) bucket.count += 1;
    }
    const max = Math.max(1, ...buckets.map((b) => b.count));
    return buckets.map((b) => ({ ...b, pct: Math.round((b.count / max) * 100) }));
  }, [activities]);

  const resolutionBreakdown = useMemo(() => {
    const total = resolutions.length || 1;
    return APPROVAL_STATUSES.map((status) => {
      const count = resolutions.filter((r) => r.approvalStatus === status).length;
      return {
        status,
        count,
        pct: resolutions.length ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [resolutions]);

  const meetingAnalytics = useMemo(() => {
    const total = meetings.length || 1;
    const completed = meetings.filter((m) => m.status === 'Completed').length;
    const rate = meetings.length ? Math.round((completed / total) * 100) : 0;
    const breakdown = MEETING_STATUSES.map((status) => {
      const count = meetings.filter((m) => m.status === status).length;
      return {
        status,
        count,
        pct: meetings.length ? Math.round((count / total) * 100) : 0,
      };
    });
    return { rate, completed, breakdown };
  }, [meetings]);

  const companyResStats = useMemo(() => {
    const counts = new Map();
    for (const c of companies) {
      counts.set(c.id, { name: c.companyName, count: 0 });
    }
    for (const r of resolutions) {
      const key = r.companyId || r.companyName || 'unassigned';
      const existing = counts.get(key) || { name: r.companyName || 'Unassigned', count: 0 };
      existing.count += 1;
      counts.set(key, existing);
    }
    const sorted = Array.from(counts.values())
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const max = Math.max(1, ...sorted.map((x) => x.count));
    return sorted.map((x) => ({ ...x, pct: Math.round((x.count / max) * 100) }));
  }, [companies, resolutions]);

  const scheduleLists = useMemo(() => {
    const upcomingBoard = meetings
      .filter((m) => m.status === 'Scheduled' && m.meetingDate >= todayStr)
      .sort((a, b) => (a.meetingDate || '').localeCompare(b.meetingDate || ''))
      .slice(0, 5);

    const pendingApprovals = approvals
      .filter((a) => ['Pending', 'Under Review'].includes(a.approvalStatus))
      .slice(0, 5);

    const deadlines = [
      ...coordinationTasks
        .filter((t) => t.status !== 'Completed' && t.dueDate)
        .map((t) => ({
          id: `task-${t.id}`,
          title: t.title,
          meta: `${t.companyName || 'Task'} • Due ${formatDate(t.dueDate, settings.dateFormat)}`,
          date: t.dueDate,
          status: t.dueDate < todayStr ? 'Overdue' : t.priority,
        })),
      ...appointedCompanies
        .filter((ac) => ac.expiryDate && ac.appointmentStatus !== 'Terminated')
        .map((ac) => ({
          id: `app-${ac.id}`,
          title: `Appointment Expiry: ${ac.companyName}`,
          meta: `Ref ${ac.appointmentRef} • ${formatDate(ac.expiryDate, settings.dateFormat)}`,
          date: ac.expiryDate,
          status: ac.expiryDate < todayStr ? 'Expired' : 'Pending',
        })),
    ]
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(0, 5);

    const followUps = actionItems
      .filter((a) => a.status !== 'Completed')
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
      .slice(0, 5);

    return { upcomingBoard, pendingApprovals, deadlines, followUps };
  }, [meetings, approvals, coordinationTasks, appointedCompanies, actionItems, todayStr, settings.dateFormat]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">SEC Operational Portal</span>
          <h1>Executive Governance Dashboard</h1>
          <p>Live corporate resolutions, board meetings, and coordination metrics from Cloud Firestore.</p>
        </div>

        <div className="row no-print">
          <Link to="/companies" className="btn btn-sm">
            <Plus size={14} /> Company
          </Link>
          <Link to="/resolutions" className="btn btn-green btn-sm">
            <Plus size={14} /> Resolution
          </Link>
          <Link to="/meetings" className="btn btn-sm">
            <Plus size={14} /> Meeting
          </Link>
          <Link to="/reports" className="btn btn-gold btn-sm">
            <BarChart3 size={14} /> Reports
          </Link>
        </div>
      </div>

      <FirebaseNotice error={compErr} />

      {/* 7 Required Statistics Cards */}
      <section className="dash-stats" aria-label="Dashboard statistics">
        <StatCard
          title="Total Appointed Companies"
          value={stats.totalAppointed}
          subtitle="Active & tracked appointments"
          icon={BriefcaseBusiness}
          tone="gold"
        />
        <StatCard
          title="Total Resolutions"
          value={stats.totalResolutions}
          subtitle="Board, special & ordinary"
          icon={FileCheck2}
          tone="emerald"
        />
        <StatCard
          title="Total Meetings"
          value={stats.totalMeetings}
          subtitle="All scheduled & held sessions"
          icon={CalendarClock}
          tone="cyan"
        />
        <StatCard
          title="Upcoming Meetings"
          value={stats.upcomingMeetingsCount}
          subtitle="Scheduled from today onward"
          icon={CalendarClock}
          tone="gold"
        />
        <StatCard
          title="Pending Resolutions"
          value={stats.pendingResolutions}
          subtitle="Draft or awaiting approval"
          icon={Clock}
          tone="gold"
        />
        <StatCard
          title="Completed Resolutions"
          value={stats.completedResolutions}
          subtitle="Approved & completed"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Actions"
          value={stats.pendingActionsCount}
          subtitle="Open follow-ups & tasks"
          icon={CheckSquare}
          tone="cyan"
        />
      </section>

      {/* Dashboard Analytics */}
      <div className="dash-section-title">Analytics &amp; Performance</div>
      <section className="grid g2" style={{ marginBottom: '1.25rem' }}>
        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Monthly Meeting Statistics</h3>
              <p>Sessions scheduled across the last 6 months</p>
            </div>
            <Link to="/meetings" className="dash-link">
              Meetings <ArrowRight size={14} />
            </Link>
          </div>
          <div className="month-chart">
            {monthlyMeetings.map((m) => (
              <div key={m.key} className="month-bar-col">
                <span className="month-bar-val">{m.count}</span>
                <div className="month-bar-track">
                  <div className="month-bar-fill" style={{ height: `${m.count ? Math.max(10, m.pct) : 0}%` }} />
                </div>
                <span className="month-bar-lbl">{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Monthly Activity Overview</h3>
              <p>System events logged over the last 6 months</p>
            </div>
            <Link to="/reports" className="dash-link">
              Reports <ArrowRight size={14} />
            </Link>
          </div>
          <div className="month-chart">
            {monthlyActivities.map((m) => (
              <div key={m.key} className="month-bar-col">
                <span className="month-bar-val">{m.count}</span>
                <div className="month-bar-track">
                  <div
                    className="month-bar-fill cyan"
                    style={{ height: `${m.count ? Math.max(10, m.pct) : 0}%` }}
                  />
                </div>
                <span className="month-bar-lbl">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid g3" style={{ marginBottom: '1.25rem' }}>
        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Resolution Status Overview</h3>
              <p>{resolutions.length} total resolutions</p>
            </div>
            <Link to="/resolutions" className="dash-link">
              View <ArrowRight size={14} />
            </Link>
          </div>
          <div className="breakdown-list">
            {resolutionBreakdown.map((item) => (
              <div key={item.status}>
                <div className="breakdown-meta">
                  <span>{item.status}</span>
                  <strong>{item.count} ({item.pct}%)</strong>
                </div>
                <div className="progress">
                  <div style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Meeting Completion Analytics</h3>
              <p>{meetingAnalytics.rate}% completion rate ({meetingAnalytics.completed}/{meetings.length})</p>
            </div>
            <Link to="/minutes" className="dash-link">
              Minutes <ArrowRight size={14} />
            </Link>
          </div>
          <div className="breakdown-list">
            {meetingAnalytics.breakdown.map((item) => (
              <div key={item.status}>
                <div className="breakdown-meta">
                  <span>{item.status}</span>
                  <strong>{item.count} ({item.pct}%)</strong>
                </div>
                <div className="progress">
                  <div style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Company-wise Resolutions</h3>
              <p>Top companies by resolution count</p>
            </div>
            <Link to="/companies" className="dash-link">
              Companies <ArrowRight size={14} />
            </Link>
          </div>
          {companyResStats.length === 0 ? (
            <p className="muted">No resolutions assigned to companies yet.</p>
          ) : (
            <div className="breakdown-list">
              {companyResStats.map((item) => (
                <div key={item.name}>
                  <div className="breakdown-meta">
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                    <strong>{item.count}</strong>
                  </div>
                  <div className="progress">
                    <div style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Schedule */}
      <div className="dash-section-title">Upcoming Schedule &amp; Deadlines</div>
      <section className="grid g2" style={{ marginBottom: '1.25rem' }}>
        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Upcoming Board Meetings</h3>
              <p>Next scheduled sessions</p>
            </div>
            <Link to="/meetings" className="dash-link">All Meetings <ArrowRight size={14} /></Link>
          </div>
          {scheduleLists.upcomingBoard.length === 0 ? (
            <p className="muted">No upcoming scheduled meetings.</p>
          ) : (
            <div className="list-stack">
              {scheduleLists.upcomingBoard.map((m) => (
                <div key={m.id} className="list-item">
                  <div>
                    <strong>{m.title}</strong>
                    <span>{m.companyName || 'General'} • {formatDate(m.meetingDate, settings.dateFormat)} {m.startTime || ''}</span>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Pending Approvals</h3>
              <p>Resolutions awaiting sign-off</p>
            </div>
            <Link to="/approvals" className="dash-link">Review <ArrowRight size={14} /></Link>
          </div>
          {scheduleLists.pendingApprovals.length === 0 ? (
            <p className="muted">No pending resolution approvals.</p>
          ) : (
            <div className="list-stack">
              {scheduleLists.pendingApprovals.map((ap) => (
                <div key={ap.id} className="list-item">
                  <div>
                    <strong>{ap.resolutionTitle}</strong>
                    <span>{ap.resolutionRef} • {ap.companyName || 'Company'}</span>
                  </div>
                  <StatusBadge status={ap.approvalStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Important Deadlines</h3>
              <p>Coordination due dates &amp; appointment expiries</p>
            </div>
            <Link to="/coordination" className="dash-link">Coordination <ArrowRight size={14} /></Link>
          </div>
          {scheduleLists.deadlines.length === 0 ? (
            <p className="muted">No upcoming deadlines recorded.</p>
          ) : (
            <div className="list-stack">
              {scheduleLists.deadlines.map((d) => (
                <div key={d.id} className="list-item">
                  <div>
                    <strong>{d.title}</strong>
                    <span>{d.meta}</span>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Follow-up Reminders</h3>
              <p>Open action items requiring attention</p>
            </div>
            <Link to="/action-items" className="dash-link">Action Items <ArrowRight size={14} /></Link>
          </div>
          {scheduleLists.followUps.length === 0 ? (
            <p className="muted">No open follow-up actions.</p>
          ) : (
            <div className="list-stack">
              {scheduleLists.followUps.map((act) => (
                <div key={act.id} className="list-item">
                  <div>
                    <strong>{act.description}</strong>
                    <span>{act.assignedPerson || 'Unassigned'} • Due {formatDate(act.dueDate, settings.dateFormat)}</span>
                  </div>
                  <StatusBadge status={act.dueDate && act.dueDate < todayStr ? 'Overdue' : act.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Activities */}
      <div className="dash-section-title">Recent Activities</div>
      <section className="grid g2">
        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Recently Created Resolutions</h3>
              <p>Latest corporate resolutions</p>
            </div>
            <Link to="/resolutions" className="dash-link">All <ArrowRight size={14} /></Link>
          </div>
          {resolutions.length === 0 ? (
            <p className="muted">No resolutions created yet.</p>
          ) : (
            <div className="list-stack">
              {resolutions.slice(0, 5).map((r) => (
                <div key={r.id} className="list-item">
                  <div>
                    <strong>{r.referenceNumber} – {r.title}</strong>
                    <span>{r.companyName || 'Company'} • {formatDate(r.resolutionDate, settings.dateFormat)}</span>
                  </div>
                  <StatusBadge status={r.approvalStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Recent Meetings</h3>
              <p>Latest board and committee meetings</p>
            </div>
            <Link to="/meetings" className="dash-link">All <ArrowRight size={14} /></Link>
          </div>
          {meetings.length === 0 ? (
            <p className="muted">No meetings created yet.</p>
          ) : (
            <div className="list-stack">
              {meetings.slice(0, 5).map((m) => (
                <div key={m.id} className="list-item">
                  <div>
                    <strong>{m.title}</strong>
                    <span>{m.meetingType} • {formatDate(m.meetingDate, settings.dateFormat)}</span>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Recently Uploaded Documents</h3>
              <p>Files stored in Firebase Storage</p>
            </div>
            <Link to="/documents" className="dash-link">Repository <ArrowRight size={14} /></Link>
          </div>
          {documents.length === 0 ? (
            <p className="muted">No documents uploaded yet.</p>
          ) : (
            <div className="list-stack">
              {documents.slice(0, 5).map((d) => (
                <div key={d.id} className="list-item">
                  <div>
                    <strong>{d.title}</strong>
                    <span>{d.category} • {formatDate(d.uploadDate, settings.dateFormat)}</span>
                  </div>
                  <span className="badge cyan">{d.fileType || 'FILE'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass">
          <div className="dash-widget-head">
            <div>
              <h3>Recent Coordination Activities</h3>
              <p>Audit trail of system actions</p>
            </div>
            <Link to="/coordination" className="dash-link">Tasks <ArrowRight size={14} /></Link>
          </div>
          {activities.length === 0 ? (
            <p className="muted">No activity recorded yet.</p>
          ) : (
            <div className="list-stack">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="list-item">
                  <div>
                    <strong>{act.eventType}</strong>
                    <span>{act.entityLabel || act.entityType} • {formatDateTime(act.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
