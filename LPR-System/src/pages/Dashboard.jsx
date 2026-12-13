import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, listClients } from '../services/lprService';
import { generateLPRReport } from '../utils/generatePDF';

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const make = (paths) =>
  function Icon({ size = 18, ...rest }) {
    return (
      <svg {...base} width={size} height={size} {...rest}>
        {paths}
      </svg>
    );
  };

const HomeIcon = make(
  <>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5 10v10h14V10" />
    <path d="M10 20v-6h4v6" />
  </>
);

const FilePlusIcon = make(
  <>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M12 12v6M9 15h6" />
  </>
);

const DocIcon = make(
  <>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h6" />
  </>
);

const PencilIcon = make(
  <>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </>
);

const ClockIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>
);

const CheckCircleIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12.5 3 3 5-6" />
  </>
);

const CalendarIcon = make(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>
);

const EyeIcon = make(
  <>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </>
);

const PrinterIcon = make(
  <>
    <path d="M7 9V3h10v6" />
    <rect x="3" y="9" width="18" height="8" rx="2" />
    <path d="M7 14h10v7H7z" />
  </>
);

const SearchIcon = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>
);



const RECENT_LIMIT = 5;

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    listClients()
      .then((data) => {
        if (active) setClients(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const statusOf = (c) => String(c.status || 'draft').toLowerCase();

    return {
      total: clients.length,
      pending: clients.filter((c) => statusOf(c) === 'pending').length,
      complete: clients.filter((c) => statusOf(c) === 'complete').length,
      thisMonth: clients.filter((c) => {
        if (!c.createdAt) return false;
        const d = new Date(c.createdAt);
        return d.getMonth() === month && d.getFullYear() === year;
      }).length,
      year,
    };
  }, [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        const statusMatch =
          statusFilter === 'All' ||
          String(c.status || 'draft').toLowerCase() === statusFilter.toLowerCase();
        if (!statusMatch) return false;
        if (!q) return true;
        const id = String(c.clientId || c.id || '').toLowerCase();
        const name = String(c.fullName || c.clientName || '').toLowerCase();
        const nic = String(c.nic || '').toLowerCase();
        return id.includes(q) || name.includes(q) || nic.includes(q);
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [clients, search, statusFilter]);

  const isFiltering = search.trim() !== '' || statusFilter !== 'All';
  const rows = showAll || isFiltering ? filtered : filtered.slice(0, RECENT_LIMIT);

  const handlePrint = (client) => {
    try {
      generateLPRReport(client);
    } catch (err) {
      console.error('PDF export failed', err);
    }
  };

  const statCards = [
    {
      label: 'Total Reports',
      value: stats.total,
      sub: 'All LPR filings',
      tone: 'gold',
      icon: <DocIcon size={20} />,
    },
    {
      label: 'Pending',
      value: stats.pending,
      sub: 'Awaiting completion',
      tone: 'cyan',
      icon: <ClockIcon size={20} />,
    },
    {
      label: 'Complete',
      value: stats.complete,
      sub: 'Ready for export',
      tone: 'emerald',
      icon: <CheckCircleIcon size={20} />,
    },
    {
      label: 'This Month',
      value: stats.thisMonth,
      sub: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      tone: 'gold',
      icon: <CalendarIcon size={20} />,
    },
  ];

  return (
    <div className="dash">
      <div className="dash-head">
        <h1>Loan Purpose Dashboard</h1>
        <button type="button" className="btn-gold btn-new" onClick={() => navigate('/client/new')}>
          <FilePlusIcon size={18} />
          New LPR
        </button>
      </div>

      <div className="stat-grid">
        {statCards.map((card) => (
          <div className="stat-card" key={card.label}>
            <div className={`stat-icon tone-${card.tone}`}>{card.icon}</div>
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{loading ? '–' : card.value}</div>
              <div className="stat-sub">{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="table-card">
        <div className="table-card-head">
          <div>
            <h2>Recent Loan Purpose Reports</h2>
            <p>
              {showAll || isFiltering
                ? `${filtered.length} report${filtered.length === 1 ? '' : 's'} found`
                : 'Latest client reports saved in the system'}
            </p>
          </div>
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

        <div className="table-tools">
          <div className="search-box">
            <SearchIcon size={16} />
            <input
              type="search"
              placeholder="Search by name, NIC, or reference"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            {['All', 'Pending', 'Complete'].map((status) => (
              <button
                key={status}
                type="button"
                className={statusFilter === status ? 'chip chip-on' : 'chip'}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="table-empty">Loading client records…</div>
        ) : rows.length === 0 ? (
          <div className="table-empty">
            <p>
              {clients.length === 0
                ? 'No reports yet. Create the first client LPR to see it here.'
                : 'No reports match your search.'}
            </p>
            {clients.length === 0 && (
              <button type="button" className="btn-green" onClick={() => navigate('/client/new')}>
                New LPR
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="lpr-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Client</th>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((client) => {
                  const ref = client.clientId || client.id;
                  const name = client.fullName || client.clientName || 'Unnamed Client';
                  const amount =
                    client.loanAmount ?? client.loanRequested ?? client.requestedAmount ?? 0;

                  return (
                    <tr key={client.id}>
                      <td className="cell-ref">{ref}</td>
                      <td>
                        <div className="cell-main">{name}</div>
                        <div className="cell-sub">{client.nic || '—'}</div>
                      </td>
                      <td className="cell-main">{client.loanType || '—'}</td>
                      <td className="cell-main">{formatCurrency(amount, 'LKR')}</td>
                      <td className="cell-main">{formatDate(client.createdAt)}</td>
                      <td>
                        <StatusBadge status={client.status} />
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="View report"
                            aria-label={`View ${ref}`}
                            onClick={() => navigate(`/client/${client.id}`)}
                          >
                            <EyeIcon size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit report"
                            aria-label={`Edit ${ref}`}
                            onClick={() => navigate(`/client/${client.id}?edit=1`)}
                          >
                            <PencilIcon size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Export PDF"
                            aria-label={`Export ${ref} as PDF`}
                            onClick={() => handlePrint(client)}
                          >
                            <PrinterIcon size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}