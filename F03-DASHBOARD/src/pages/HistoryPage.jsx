import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { PAGE_SIZE } from '../utils/constants';
import { fmtDateTime } from '../utils/format';
import { EmptyState, ErrorState, Pager, Spinner, StatusBadge } from '../components/ui';

export default function HistoryPage() {
  const { history, loading, error } = useApplications();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? history.filter((h) => `${h.companyName} ${h.description} ${h.staffName || ''}`.toLowerCase().includes(s)) : history;
  }, [history, q]);

  if (loading) return <Spinner label="Loading history…" />;
  if (error) return <ErrorState error={error} title="Could not load history" />;

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <section className="glass">
      <p className="muted">The most recent {history.length >= 300 ? '300 ' : ''}actions across all applications. Open an application to see its full history.</p>
      <div className="field">
        <label htmlFor="h-q">Search history</label>
        <div className="search-box"><Search size={16} aria-hidden="true" />
          <input id="h-q" type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Company, action or staff name" />
        </div>
      </div>
      {slice.length === 0 ? (
        <EmptyState title={q ? 'No history matches your search' : 'No history recorded yet'} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date &amp; Time</th><th>Company</th><th>Action</th><th>Staff</th><th>Previous Status</th><th>New Status</th></tr></thead>
            <tbody>
              {slice.map((h) => (
                <tr key={h.id}>
                  <td data-label="Date">{fmtDateTime(h.createdAt)}</td>
                  <td data-label="Company"><Link to={`/applications/${h.applicationId}`}>{h.companyName || 'Application'}</Link></td>
                  <td data-label="Action">{h.description}</td>
                  <td data-label="Staff">{h.staffName || '—'}</td>
                  <td data-label="Previous">{h.previousStatus ? <StatusBadge status={h.previousStatus} /> : '—'}</td>
                  <td data-label="New">{h.newStatus ? <StatusBadge status={h.newStatus} /> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={current} pages={pages} total={rows.length} onPage={setPage} />
    </section>
  );
}
