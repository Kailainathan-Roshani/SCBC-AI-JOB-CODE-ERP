import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiFilePlus, FiFileText, FiRefreshCw, FiSearch } from 'react-icons/fi';
import StatusBadge from '../components/StatusBadge';
import { APPLICATION_STATUSES } from '../data/options';
import { isFirebaseConfigured } from '../firebase';
import { formatDateValue } from '../lib/formSchema';
import { listApplications } from '../lib/firestore';

export default function ReviewDashboard() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchList = async () => {
    setLoading(true);
    setError('');
    if (!isFirebaseConfigured()) {
      setApplications([]);
      setLoading(false);
      return;
    }
    try {
      const rows = await listApplications();
      setApplications(rows);
    } catch (err) {
      setError(err?.message || 'Unable to load VPR applications from Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (!isFirebaseConfigured()) {
      Promise.resolve().then(() => {
        if (!active) return;
        setApplications([]);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    listApplications()
      .then((rows) => {
        if (!active) return;
        setApplications(rows);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load VPR applications from Firestore.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const counts = { total: applications.length, Pending: 0, 'Under Review': 0, Completed: 0 };
    for (const app of applications) {
      if (counts[app.status] !== undefined) {
        counts[app.status] += 1;
      }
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

  const configured = isFirebaseConfigured();

  return (
    <div className="container main">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Employee Assessment Console</div>
          <h1>VPR Review Dashboard</h1>
          <p className="muted">
            Direct access to all submitted Visa Purpose Report applications without login gates.
          </p>
        </div>

        <div className="row">
          <button type="button" className="btn" onClick={fetchList} disabled={loading}>
            <FiRefreshCw />
            <span>Refresh</span>
          </button>
          <Link to="/form" className="btn btn-gold">
            <FiFilePlus />
            <span>New VPR Form</span>
          </Link>
        </div>
      </div>

      {!configured && (
        <div className="notice">
          Firebase credentials in <code>.env</code> are still placeholders (<code>xxx</code>).
          Add your Firestore &amp; Storage config to load live submissions.
        </div>
      )}

      {error && <div className="notice">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat">
            {stats.total}
            <small className="muted">Total Applications</small>
          </div>
        </div>
        <div className="stat-card gold">
          <div className="stat">
            {stats.Pending}
            <small className="muted">Pending</small>
          </div>
        </div>
        <div className="stat-card cyan">
          <div className="stat">
            {stats['Under Review']}
            <small className="muted">Under Review</small>
          </div>
        </div>
        <div className="stat-card emerald">
          <div className="stat">
            {stats.Completed}
            <small className="muted">Completed</small>
          </div>
        </div>
      </div>

      <div className="glass">
        <div className="searchbar">
          <div className="searchbar-input" style={{ position: 'relative' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by VPR code, client name, NIC, passport, or destination..."
            />
          </div>

          <div className="step-chips" role="tablist" aria-label="Filter by status">
            {['All', ...APPLICATION_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`step-chip${statusFilter === st ? ' active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <h4>Loading Applications</h4>
            <p>Fetching records from Firestore...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <FiSearch size={24} />
            <h4>No VPR Applications Found</h4>
            <p>
              {applications.length === 0
                ? 'Submit a new VPR application to see it listed here.'
                : 'No records match your current search or status filter.'}
            </p>
            <Link to="/form" className="btn btn-gold btn-sm">
              Start VPR Form
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Client Code</th>
                  <th>Applicant</th>
                  <th>Destination &amp; Visa</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Report</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
                  <tr key={app.id} onClick={() => navigate(`/review/${app.id}`)}>
                    <td>
                      <strong>{app.clientCode}</strong>
                    </td>
                    <td>
                      <div>{app.personal?.fullName || '—'}</div>
                      <small className="muted">
                        {app.personal?.passport || '—'} · {app.personal?.contact || '—'}
                      </small>
                    </td>
                    <td>
                      <div>{app.visa?.destination || '—'}</div>
                      <small className="muted">{app.visa?.visaType || '—'}</small>
                    </td>
                    <td>{formatDateValue(app.submittedAt || app.declaration?.submittedAt)}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Link to={`/report/${app.id}`} className="btn btn-sm">
                        <FiFileText size={13} />
                        <span>Report</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
