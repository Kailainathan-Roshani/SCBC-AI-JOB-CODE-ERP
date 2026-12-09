import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { APPROVED_STATUSES, PENDING_STATUSES, REJECTED_STATUSES, STATUSES, STATUS_META, statusLabel } from '../utils/constants';
import { buildExportRows, buildStaffReportRows, buildStatusReportRows, exportRows } from '../utils/exportExcel';
import { ErrorState, Spinner, StatCard } from '../components/ui';
import { BarChart3, CheckCircle2, Clock, FileEdit, Send, XCircle, Building2 } from 'lucide-react';

const COLORS = { muted: '#94A3B8', gold: '#EAB308', cyan: '#22D3EE', orange: '#FB923C', ok: '#10B981', bad: '#F87171', green: '#4ADE80' };

function HBars({ items, label }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="hbars" aria-label={label}>
      {items.map((i) => (
        <li key={i.label}>
          <span className="hbar-label">{i.label}</span>
          <span className="hbar-track"><span className="hbar-fill" style={{ width: `${(i.value / max) * 100}%`, background: i.color || 'linear-gradient(90deg,#EAB308,#10B981)' }} /></span>
          <span className="hbar-value">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Reports() {
  const { applications, staff, loading, error } = useApplications();

  const data = useMemo(() => {
    const n = (list) => applications.filter((a) => list.includes(a.status)).length;
    const byStatus = STATUSES.map((s) => ({ label: statusLabel(s), value: applications.filter((a) => a.status === s).length, color: COLORS[STATUS_META[s].badge] }));
    const staffNames = new Map(staff.map((s) => [s.id, s.fullName]));
    const staffCount = new Map();
    for (const a of applications) {
      const key = a.createdBy?.id || '—';
      staffCount.set(key, (staffCount.get(key) || 0) + 1);
    }
    const byStaff = [...staffCount].map(([id, value]) => ({ label: staffNames.get(id) || (id === '—' ? 'Not recorded' : id), value })).sort((a, b) => b.value - a.value);
    const months = new Map();
    for (const a of applications) {
      const k = (a.applicationDate || '').slice(0, 7);
      if (k) months.set(k, (months.get(k) || 0) + 1);
    }
    const monthly = [...months].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([label, value]) => ({ label, value }));
    return {
      total: applications.length, draft: n(['Draft']), pending: n(PENDING_STATUSES), submitted: n(['Submitted to ROC']),
      approved: n(APPROVED_STATUSES), rejected: n(REJECTED_STATUSES), completed: n(['Completed']),
      byStatus, byStaff, monthly,
    };
  }, [applications, staff]);

  if (loading) return <Spinner label="Loading reports…" />;
  if (error) return <ErrorState error={error} />;

  const run = (rows, sheet, file) => {
    if (!rows.length) { toast.error('There is nothing to export yet.'); return; }
    toast.success(`Exported ${exportRows(rows, sheet, file)} rows.`);
  };
  const approvedPct = data.approved + data.pending ? Math.round((data.approved / (data.approved + data.pending)) * 100) : 0;

  return (
    <div className="stack">
      <div className="grid g4">
        <StatCard icon={Building2} label="Total Applications" value={data.total} tone="gold" />
        <StatCard icon={FileEdit} label="Draft" value={data.draft} tone="gold" />
        <StatCard icon={Clock} label="Pending" value={data.pending} hint="Awaiting ROC action / submission" tone="cyan" />
        <StatCard icon={Send} label="Submitted to ROC" value={data.submitted} tone="cyan" />
        <StatCard icon={CheckCircle2} label="Approved" value={data.approved} hint="Approved or completed" tone="emerald" />
        <StatCard icon={XCircle} label="Rejected / Resubmission" value={data.rejected} tone="red" />
        <StatCard icon={BarChart3} label="Completed" value={data.completed} tone="emerald" />
      </div>

      <div className="grid g2">
        <section className="glass"><h2>Applications by Status</h2><HBars items={data.byStatus} label="Applications by status" /></section>
        <section className="glass"><h2>Approved vs Pending</h2>
          <div className="split-bar" role="img" aria-label={`${data.approved} approved, ${data.pending} pending`}>
            <span style={{ width: `${approvedPct}%`, background: '#10B981' }} /><span style={{ width: `${100 - approvedPct}%`, background: '#EAB308' }} />
          </div>
          <p className="muted"><strong style={{ color: '#10B981' }}>{data.approved}</strong> approved / completed · <strong style={{ color: '#EAB308' }}>{data.pending}</strong> pending ({data.approved + data.pending ? `${approvedPct}% approved` : 'no data yet'})</p>
        </section>
        <section className="glass"><h2>Applications Handled by Each Staff Member</h2>
          {data.byStaff.length ? <HBars items={data.byStaff} label="Applications by staff" /> : <p className="muted">No applications yet.</p>}
          <small className="muted">Counts the staff member who created each application.</small></section>
        <section className="glass"><h2>Monthly Application Summary</h2>
          {data.monthly.length ? <HBars items={data.monthly} label="Applications per month" /> : <p className="muted">No applications yet.</p>}</section>
      </div>

      <section className="glass"><h2>Excel Reports</h2>
        <p className="muted">Exports never include NIC numbers, addresses of directors or document contents.</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => run(buildExportRows(applications), 'F03 Applications', 'F03_All_Applications')}><Download size={15} aria-hidden="true" /> All applications</button>
          <button type="button" className="btn" onClick={() => run(buildStaffReportRows(applications, staff), 'Staff Report', 'F03_Staff_Report')}><Download size={15} aria-hidden="true" /> Staff-wise report</button>
          <button type="button" className="btn" onClick={() => run(buildStatusReportRows(applications, STATUSES), 'Status Report', 'F03_Status_Report')}><Download size={15} aria-hidden="true" /> Status report</button>
        </div>
        <p className="muted"><small>For filtered application exports, use the Export buttons on All Filings after applying filters.</small></p>
      </section>
    </div>
  );
}
