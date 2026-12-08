import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Clock, FilePlus2, RotateCcw } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { APPROVED_STATUSES, PENDING_STATUSES, REJECTED_STATUSES } from '../utils/constants';
import { fmtDate, fmtDateTime } from '../utils/format';
import { EmptyState, ErrorState, Spinner, StatCard, StatusBadge } from '../components/ui';

export default function Dashboard() {
  const { applications, history, loading, error } = useApplications();
  if (loading) return <Spinner label="Loading dashboard…" />;
  if (error) return <ErrorState error={error} title="Could not load applications" />;

  const live = new Set(applications.map((a) => a.id));
  const n = (list) => applications.filter((a) => list.includes(a.status)).length;
  const recent = applications.slice(0, 5); // already newest-first
  const updates = history.filter((h) => live.has(h.applicationId) && ['status_changed', 'created'].includes(h.action)).slice(0, 6);

  return (
    <div className="stack">
      <div className="grid g4">
        <StatCard icon={Building2} label="Total F03 Cases" value={applications.length} to="/records" tone="gold" />
        <StatCard icon={Clock} label="Pending with ROC" value={n(PENDING_STATUSES)} hint="Awaiting ROC action or submission" to="/pending" tone="cyan" />
        <StatCard icon={CheckCircle2} label="Approved" value={n(APPROVED_STATUSES)} hint="Approved or completed" to="/approved" tone="emerald" />
        <StatCard icon={RotateCcw} label="Rejected / Resubmission" value={n(REJECTED_STATUSES)} to="/rejected" tone="red" />
      </div>

      <div className="grid g2">
        <section className="glass" aria-labelledby="recent-h">
          <div className="row between"><h2 id="recent-h">Recent Applications</h2><Link to="/records" className="btn btn-sm">View all</Link></div>
          {recent.length === 0 ? (
            <EmptyState title="No applications yet">Create the first F03 filing to see it here.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Company</th><th>Proposed name</th><th>Status</th></tr></thead>
                <tbody>
                  {recent.map((a) => (
                    <tr key={a.id}>
                      <td><Link to={`/applications/${a.id}`}>{a.company.name || '(no name)'}</Link><br /><small>{a.company.regNo || '—'}</small></td>
                      <td>{a.nameChange.proposed1 || '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="glass" aria-labelledby="upd-h">
          <h2 id="upd-h">Latest Status Updates</h2>
          {updates.length === 0 ? (
            <EmptyState title="No updates yet" />
          ) : (
            <ul className="timeline">
              {updates.map((h) => (
                <li key={h.id}>
                  <Link to={`/applications/${h.applicationId}`}>{h.companyName || 'Application'}</Link>
                  <div>{h.description}</div>
                  <small>{h.staffName ? `${h.staffName} · ` : ''}{fmtDateTime(h.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid g2">
        <section className="glass" aria-labelledby="added-h">
          <h2 id="added-h">Recently Added Companies</h2>
          {recent.length === 0 ? <EmptyState title="Nothing added yet" /> : (
            <ul className="plain-list">
              {recent.map((a) => (
                <li key={a.id}><Link to={`/applications/${a.id}`}>{a.company.name || '(no name)'}</Link><small>{a.refNo ? `${a.refNo} · ` : ''}Added {fmtDate(a.applicationDate)}{a.createdBy?.name ? ` by ${a.createdBy.name}` : ''}</small></li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass cta" aria-labelledby="qa-h">
          <h2 id="qa-h">Quick Action</h2>
          <p>Start a new Form 03 company name change filing.</p>
          <Link to="/new" className="btn btn-gold"><FilePlus2 size={16} aria-hidden="true" /> New F03 Filing</Link>
        </section>
      </div>
    </div>
  );
}
