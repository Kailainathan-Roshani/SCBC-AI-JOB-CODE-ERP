import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEye,
  FiFilePlus,
  FiFileText,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiSend,
} from 'react-icons/fi';
import StatusBadge from '../components/StatusBadge';
import { APPLICATION_STATUSES } from '../data/options';
import { isFirebaseConfigured } from '../firebase';
import { formatDateValue } from '../lib/formSchema';
import { listApplications } from '../lib/firestore';

const RECENT_LIMIT = 5;

export default function ReviewDashboard() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showAll, setShowAll] = useState(false);

  const configured = isFirebaseConfigured();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    if (!configured) {
      setApplications([]);
      setLoading(false);
      return;
    }
    try {
      setApplications(await listApplications());
    } catch (err) {
      setError(err?.message || 'Unable to load VPR applications from Firestore.');
    } finally {
      setLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const stats = useMemo(() => {
    const counts = { total: applications.length, Pending: 0, 'Under Review': 0, Completed: 0 };
    for (const app of applications) {
      if (counts[app.status] !== undefined) counts[app.status] += 1;
    }
    return counts;
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        app.clientCode,
        app.personal?.fullName,
        app.personal?.nic,
        app.personal?.passport,
        app.visa?.destination,
        app.visa?.visaType,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, search, statusFilter]);

  const isFiltering = search.trim() !== '' || statusFilter !== 'All';
  const rows = showAll || isFiltering ? filtered : filtered.slice(0, RECENT_LIMIT);

  const statCards = [
    { label: 'Total Applications', value: stats.total, sub: 'All VPR filings', tone: 'gold', icon: <FiFileText size={20} /> },
    { label: 'Pending', value: stats.Pending, sub: 'Awaiting assessment', tone: 'gold', icon: <FiClock size={20} /> },
    { label: 'Under Review', value: stats['Under Review'], sub: 'Being assessed', tone: 'cyan', icon: <FiSend size={20} /> },
    { label: 'Completed', value: stats.Completed, sub: 'Report ready', tone: 'emerald', icon: <FiCheckCircle size={20} /> },
  ];

  return (
    <div className="container main dash">
      <div className="dash-head">
        <h1>Visa Purpose Dashboard</h1>
        <Link to="/form?step=0" className="btn btn-gold btn-new">
          <FiFilePlus size={18} />
          <span>New VPR</span>
        </Link>
      </div>

      {!configured && (
        <div className="notice">
          Firebase credentials in <code>.env</code> are still placeholders (<code>xxx</code>). Add
          your Firestore &amp; Storage config to load live submissions.
        </div>
      )}
      {error && <div className="notice">{error}</div>}

      <div className="kpi-grid">
        {statCards.map((card) => (
          <div className="kpi" key={card.label}>
            <div className={`kpi-icon tone-${card.tone}`}>{card.icon}</div>
            <div>
              <div className="kpi-label">{card.label}</div>
              <div className="kpi-value">{loading ? '–' : card.value}</div>
              <div className="kpi-sub">{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="table-card">
        <div className="table-card-head">
          <div>
            <h2>Recent Visa Purpose Reports</h2>
            <p>
              {showAll || isFiltering
                ? `${filtered.length} application${filtered.length === 1 ? '' : 's'} found`
                : 'Latest applications submitted to Firestore'}
            </p>
          </div>
          <div className="row">
            <button type="button" className="btn-outline" onClick={load} disabled={loading}>
              <FiRefreshCw size={14} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setShowAll((v) => !v);
                setSearch('');
                setStatusFilter('All');
              }}
            >
              {showAll ? 'Show Recent' : 'View All'}
            </button>
          </div>
        </div>

        <div className="table-tools">
          <div className="search-box">
            <FiSearch size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, NIC, passport, destination"
            />
          </div>
          <div className="filter-group">
            {['All', ...APPLICATION_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={statusFilter === st ? 'chip chip-on' : 'chip'}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="table-empty">Loading applications…</div>
        ) : rows.length === 0 ? (
          <div className="table-empty">
            <p>
              {applications.length === 0
                ? 'No applications yet. Submit the first VPR to see it here.'
                : 'No applications match your search or filter.'}
            </p>
            {applications.length === 0 && (
              <Link to="/form?step=0" className="btn btn-green">
                Start VPR Form
              </Link>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="vpr-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Applicant</th>
                  <th>Destination</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((app) => (
                  <tr key={app.id}>
                    <td className="cell-ref">{app.clientCode}</td>
                    <td>
                      <div className="cell-main">{app.personal?.fullName || '—'}</div>
                      <div className="cell-sub">{app.personal?.passport || app.personal?.nic || '—'}</div>
                    </td>
                    <td>
                      <div className="cell-main">{app.visa?.destination || '—'}</div>
                      <div className="cell-sub">{app.visa?.visaType || '—'}</div>
                    </td>
                    <td className="cell-main">
                      {formatDateValue(app.submittedAt || app.declaration?.submittedAt)}
                    </td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className="icon-act"
                          title="View report"
                          aria-label={`View report ${app.clientCode}`}
                          onClick={() => navigate(`/report/${app.id}`)}
                        >
                          <FiEye size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-act"
                          title="Review & update status"
                          aria-label={`Review ${app.clientCode}`}
                          onClick={() => navigate(`/review/${app.id}`)}
                        >
                          <FiEdit2 size={16} />
                        </button>
                        <a
                          className="icon-act"
                          title="Open printable report"
                          aria-label={`Print ${app.clientCode}`}
                          href={`/report/${app.id}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FiPrinter size={16} />
                        </a>
                      </div>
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