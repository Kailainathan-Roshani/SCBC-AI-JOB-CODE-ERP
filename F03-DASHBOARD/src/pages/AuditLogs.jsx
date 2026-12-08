import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Eye, Search } from 'lucide-react';
import { subscribeAudit } from '../services/applicationsService';
import { AUDIT_TYPES, PAGE_SIZE } from '../utils/constants';
import { fmtDateTime } from '../utils/format';
import { exportRows } from '../utils/exportExcel';
import { EmptyState, ErrorState, Pager, Spinner } from '../components/ui';

const NONE = { staff: '', company: '', action: '', from: '', to: '' };
const ymd = (d) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');

export default function AuditLogs() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [f, setF] = useState(NONE);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  useEffect(() => subscribeAudit(setRows, setError), []);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setPage(1); };

  const filtered = useMemo(() => (rows || []).filter((r) => {
    if (f.staff && !(r.staffName || '').toLowerCase().includes(f.staff.toLowerCase())) return false;
    if (f.company && !(r.companyName || '').toLowerCase().includes(f.company.toLowerCase())) return false;
    if (f.action && r.action !== f.action) return false;
    const d = ymd(r.createdAt);
    if (f.from && d < f.from) return false;
    if (f.to && d > f.to) return false;
    return true;
  }), [rows, f]);

  if (error) return <ErrorState error={error} title="Could not load audit logs" />;
  if (!rows) return <Spinner label="Loading audit logs…" />;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const isFiltered = JSON.stringify(f) !== JSON.stringify(NONE);

  const exportIt = () => {
    if (!filtered.length) { toast.error('There are no audit entries to export.'); return; }
    const n = exportRows(filtered.map((r) => ({
      'Audit ID': r.id, 'Date & Time': fmtDateTime(r.createdAt), 'Staff ID': r.staffId || '', 'Staff Name': r.staffName, Action: r.action,
      'Application ID': r.applicationId || '', Company: r.companyName || '', Description: r.description,
      'Previous Value': r.previousValue || '', 'New Value': r.newValue || '',
    })), 'Audit Logs', 'F03_Audit_Logs');
    toast.success(`Exported ${n} audit entries.`);
  };

  return (
    <div className="stack">
      <div className="notice">Audit entries are append-only in the app and in the security rules, and carry the selected “Working As” name. Because there is no login, they show who was <em>selected</em>, are not proof of identity, and are not tamper-proof.</div>
      <section className="glass">
        <div className="toolbar">
          <div className="field"><label htmlFor="a-staff">Staff name</label><div className="search-box"><Search size={16} aria-hidden="true" /><input id="a-staff" type="text" value={f.staff} onChange={set('staff')} /></div></div>
          <div className="field"><label htmlFor="a-co">Company name</label><div className="search-box"><Search size={16} aria-hidden="true" /><input id="a-co" type="text" value={f.company} onChange={set('company')} /></div></div>
          <div className="field"><label htmlFor="a-act">Action type</label>
            <select id="a-act" value={f.action} onChange={set('action')}><option value="">All actions</option>{AUDIT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label htmlFor="a-from">From</label><input id="a-from" type="date" value={f.from} max={f.to || undefined} onChange={set('from')} /></div>
          <div className="field"><label htmlFor="a-to">To</label><input id="a-to" type="date" value={f.to} min={f.from || undefined} onChange={set('to')} /></div>
        </div>
        <div className="row between toolbar-actions">
          <button type="button" className="btn btn-sm" disabled={!isFiltered} onClick={() => { setF(NONE); setPage(1); }}>Clear Filters</button>
          <button type="button" className="btn btn-sm" onClick={exportIt}><Download size={15} aria-hidden="true" /> Export {isFiltered ? 'filtered' : 'all'} to Excel</button>
        </div>
        {slice.length === 0 ? <EmptyState title={isFiltered ? 'No audit entries match your filters' : 'No audit entries yet'}>{!isFiltered && 'Actions such as creating applications or changing status will appear here.'}</EmptyState> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date &amp; Time</th><th>Staff</th><th>Action</th><th>Company</th><th>Description</th><th>Details</th></tr></thead>
            <tbody>{slice.map((r) => (
              <tr key={r.id}>
                <td>{fmtDateTime(r.createdAt)}</td><td>{r.staffName}</td><td><span className="badge cyan">{r.action}</span></td>
                <td>{r.applicationId ? <Link to={`/applications/${r.applicationId}`}>{r.companyName || 'Application'}</Link> : (r.companyName || '—')}</td>
                <td>{r.description}</td>
                <td><button type="button" className="btn btn-sm" onClick={() => setDetail(r)} aria-label={`View audit details: ${r.description}`}><Eye size={14} aria-hidden="true" /> View</button></td>
              </tr>))}
            </tbody>
          </table></div>
        )}
        <Pager page={cur} pages={pages} total={filtered.length} onPage={setPage} />
        {rows.length >= 500 && <p className="muted"><small>Showing the most recent 500 entries.</small></p>}
      </section>

      {detail && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setDetail(null); }}>
          <div className="glass modal modal-wide" role="dialog" aria-modal="true" aria-label="Audit entry details">
            <h2>{detail.action}</h2>
            <dl className="kvs kvs-3">
              {[['Audit ID', detail.id], ['Date & time', fmtDateTime(detail.createdAt)], ['Staff', `${detail.staffName}${detail.staffId ? ` (${detail.staffId})` : ''}`], ['Company', detail.companyName || '—'], ['Application ID', detail.applicationId || '—'], ['Description', detail.description]]
                .map(([k, v]) => <div className="kv" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            {detail.changes?.length > 0 ? (
              <div className="table-wrap"><table><thead><tr><th>Field</th><th>Previous value</th><th>New value</th></tr></thead>
                <tbody>{detail.changes.map((c, i) => <tr key={i}><td>{c.field}</td><td>{c.from || '—'}</td><td>{c.to || '—'}</td></tr>)}</tbody></table></div>
            ) : (
              <dl className="kvs kvs-3">
                <div className="kv"><dt>Previous value</dt><dd>{detail.previousValue || '—'}</dd></div>
                <div className="kv"><dt>New value</dt><dd>{detail.newValue || '—'}</dd></div>
              </dl>
            )}
            <div className="row modal-actions"><button type="button" className="btn" onClick={() => setDetail(null)} autoFocus>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
