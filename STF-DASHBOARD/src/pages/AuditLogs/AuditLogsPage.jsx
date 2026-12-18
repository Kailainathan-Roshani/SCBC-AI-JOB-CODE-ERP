import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/formatters';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 15;

export default function AuditLogsPage() {
  const { auditLogs } = useApp();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const actions = useMemo(() => {
    return Array.from(new Set(auditLogs.map((l) => l.action))).filter(Boolean).sort();
  }, [auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (actionFilter && l.action !== actionFilter) return false;
      if (q) {
        const hit =
          (l.action || '').toLowerCase().includes(q) ||
          (l.relatedRecord || '').toLowerCase().includes(q) ||
          (l.staffName || '').toLowerCase().includes(q) ||
          (l.description || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [auditLogs, search, actionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Operational Trail</span>
          <h1>Audit Logs ({auditLogs.length})</h1>
          <p style={{ marginBottom: 0 }}>
            Chronological log of company registrations, SSCL filings, document uploads, payments, and rule updates.
          </p>
        </div>
      </div>

      <div className="notice">
        <ShieldAlert size={18} style={{ flex: 'none', marginTop: 2 }} />
        <div>
          <strong>Audit Security Limitation:</strong> Client-side audit logs recorded in a no-login
          frontend application are operational traces and are <strong>not tamper-proof</strong>.
          Production deployments requiring forensic non-repudiation must enforce Firebase
          Authentication and trusted server-side (Cloud Functions / backend) append-only audit
          writes.
        </div>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search Record / Staff / Description</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
              />
              <input
                type="text"
                style={{ paddingLeft: '2.1rem' }}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search audit trail..."
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Action Type</label>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Actions</option>
              {actions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => {
                setSearch('');
                setActionFilter('');
                setPage(1);
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      <div className="glass">
        {paged.length === 0 ? (
          <div className="empty-state">
            <ShieldCheck size={34} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
            <h3>No Audit Events Recorded</h3>
            <p>All create, update, submit, upload, payment, and delete events are logged here.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Related Record</th>
                    <th>Staff Name</th>
                    <th>Date & Time</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <span className="badge gold">{l.action}</span>
                      </td>
                      <td>
                        <strong>{l.relatedRecord}</strong>
                      </td>
                      <td>{l.staffName}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(l.timestamp || l.createdAt)}</td>
                      <td>{l.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
