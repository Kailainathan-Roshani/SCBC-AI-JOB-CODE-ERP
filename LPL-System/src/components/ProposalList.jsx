import { useMemo, useState } from 'react';
import { FiEye, FiSearch, FiInbox, FiTrash2 } from 'react-icons/fi';
import { STATUSES, STATUS_BADGE, lkr, fmtDate } from '../constants';

export default function ProposalList({ proposals, loading, onView, onDelete }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return proposals.filter(
      (p) =>
        (!status || p.status === status) &&
        (!t || [p.proposalNumber, p.clientName, p.loanType].some((v) => (v || '').toLowerCase().includes(t)))
    );
  }, [proposals, q, status]);

  return (
    <section style={{ padding: '1.1rem 0 0' }}>
      <div className="glass panel-card">
        <div className="panel-heading">
          <div>
            <h2>Submitted Proposals</h2>
            <p>{proposals.length} total · updates live from Firestore</p>
          </div>
        </div>

        <div className="filter-row">
          <div className="searchbar">
            <FiSearch />
            <input type="text" placeholder="Search proposal no., client or loan type" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {loading ? (
          <div style={{ display: 'grid', gap: '.8rem' }}>{[1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><FiInbox /></div>
            <h3>No proposals found</h3>
            <p>{proposals.length ? 'Try a different search or filter.' : 'Submitted proposals will appear here.'}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Proposal No.</th><th>Client Name</th><th>Loan Type</th>
                  <th>Requested Amount</th><th>Submitted</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.proposalNumber}</strong></td>
                    <td>{p.clientName}<span className="table-sub muted">{p.clientId}</span></td>
                    <td>{p.loanType}</td>
                    <td>{lkr(p.requestedAmount)}</td>
                    <td>{fmtDate(p.createdAt?.toDate?.())}</td>
                    <td><span className={`badge ${STATUS_BADGE[p.status] || 'muted'}`}>{p.status}</span></td>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap', gap: '.4rem' }}>
                        <button className="btn btn-sm" onClick={() => onView(p)}><FiEye /> View Details</button>
                        <button className="icon-btn danger" title="Delete proposal" aria-label={`Delete ${p.proposalNumber}`} onClick={() => onDelete(p)}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}