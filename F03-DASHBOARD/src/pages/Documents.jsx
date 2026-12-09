import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, ExternalLink, Eye, FileText, Search } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { getFile } from '../services/documentStore';
import { DOC_CATEGORIES, DOC_LABEL, PAGE_SIZE } from '../utils/constants';
import { fmtDateTime, fmtSize } from '../utils/format';
import { EmptyState, ErrorState, Pager, Spinner } from '../components/ui';

const NONE = { q: '', category: '', company: '' };

export default function Documents() {
  const { applications, loading, error } = useApplications();
  const [f, setF] = useState(NONE);
  const [page, setPage] = useState(1);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setPage(1); };

  const rows = useMemo(() => applications.flatMap((a) => a.documents.map((d) => ({ ...d, app: a }))), [applications]);
  const companies = useMemo(() => [...new Set(applications.map((a) => a.company.name).filter(Boolean))].sort(), [applications]);
  const filtered = useMemo(() => rows.filter((r) => {
    const q = f.q.trim().toLowerCase();
    if (q && !`${r.fileName} ${r.app.company.name} ${r.app.company.regNo} ${r.app.refNo}`.toLowerCase().includes(q)) return false;
    if (f.category && r.category !== f.category) return false;
    if (f.company && r.app.company.name !== f.company) return false;
    return true;
  }).sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt))), [rows, f]);

  if (loading) return <Spinner label="Loading documents…" />;
  if (error) return <ErrorState error={error} />;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const isFiltered = JSON.stringify(f) !== JSON.stringify(NONE);

  async function open(r, download) {
    try {
      const blob = await getFile(r.app.id, r.id);
      if (!(blob instanceof Blob)) { toast.error('This file is not stored on this computer. Documents stay in the browser they were attached from.'); return; }
      const url = URL.createObjectURL(new Blob([blob], { type: r.type }));
      if (download) {
        const a = document.createElement('a'); a.href = url; a.download = r.fileName; document.body.appendChild(a); a.click(); a.remove();
      } else window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) { toast.error(`Could not open the file: ${err.message}`); }
  }

  return (
    <div className="stack">
      <div className="notice">Files are kept only in the browser they were attached from (never in public cloud storage). Preview / download works on that computer; elsewhere only the file details are shown. Add or replace documents from an application’s Edit page.</div>
      <section className="glass">
        <div className="toolbar">
          <div className="field grow"><label htmlFor="d-q">Search documents</label><div className="search-box"><Search size={16} aria-hidden="true" />
            <input id="d-q" type="text" value={f.q} onChange={set('q')} placeholder="File name, company or registration number" /></div></div>
          <div className="field"><label htmlFor="d-cat">Category</label><select id="d-cat" value={f.category} onChange={set('category')}><option value="">All categories</option>{DOC_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
          <div className="field"><label htmlFor="d-co">Company</label><select id="d-co" value={f.company} onChange={set('company')}><option value="">All companies</option>{companies.map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="toolbar-actions"><button type="button" className="btn btn-sm" disabled={!isFiltered} onClick={() => { setF(NONE); setPage(1); }}>Clear Filters</button></div>
        {slice.length === 0 ? <EmptyState title={isFiltered ? 'No documents match your filters' : 'No documents uploaded yet'}>{!isFiltered && 'Documents attached to F03 applications appear here.'}</EmptyState> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Document</th><th>Company</th><th>Reg. No.</th><th>Category</th><th>Application</th><th>Uploaded By</th><th>Upload Date</th><th>Actions</th></tr></thead>
            <tbody>{slice.map((r) => (
              <tr key={`${r.app.id}-${r.id}`}>
                <td><FileText size={14} className="inline-icon" aria-hidden="true" /> {r.fileName}<br /><small>{fmtSize(r.size)}</small></td>
                <td>{r.app.company.name || '—'}</td><td>{r.app.company.regNo || '—'}</td><td>{DOC_LABEL[r.category] || r.category}</td>
                <td>{r.app.refNo || r.app.id.slice(0, 6)}</td><td>{r.uploadedBy?.name || '—'}</td>
                <td>{fmtDateTime(r.uploadedAt ? new Date(r.uploadedAt) : null)}</td>
                <td><div className="row actions-cell">
                  <button type="button" className="btn btn-sm" onClick={() => open(r, false)} aria-label={`Preview ${r.fileName}`}><Eye size={14} aria-hidden="true" /> Preview</button>
                  <button type="button" className="btn btn-sm" onClick={() => open(r, true)} aria-label={`Download ${r.fileName}`}><Download size={14} aria-hidden="true" /> Download</button>
                  <Link className="btn btn-sm" to={`/applications/${r.app.id}`}><ExternalLink size={14} aria-hidden="true" /> Application</Link>
                </div></td>
              </tr>))}
            </tbody>
          </table></div>
        )}
        <Pager page={cur} pages={pages} total={filtered.length} onPage={setPage} />
      </section>
    </div>
  );
}
