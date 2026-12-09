import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Eye, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { restoreApplication, softDeleteApplication } from '../services/applicationsService';
import { runtime, statusLabel, PAGE_SIZE, STATUSES } from '../utils/constants';
import { fmtDate } from '../utils/format';
import { exportApplications } from '../utils/exportExcel';
import { ConfirmDialog, EmptyState, ErrorState, Pager, Spinner, StatusBadge } from '../components/ui';

const NO_FILTERS = { q: '', status: '', type: '', from: '', to: '' };

/**
 * One table used by All Records / Pending / Approved / Rejected.
 * `group` limits the statuses that page shows (null = everything).
 */
export default function Records({ group = null, title, intro, exportLabel = 'all', variant = 'filings' }) {
  const { applications, all, loading, error, current } = useApplications();
  const companies = variant === 'companies';
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setFilters(NO_FILTERS); setPage(1); setShowDeleted(false); }, [group]);
  const set = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };

  const base = useMemo(() => {
    const source = showDeleted ? all.filter((a) => a.deleted) : applications;
    return group ? source.filter((a) => group.includes(a.status)) : source;
  }, [applications, all, group, showDeleted]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const qKey = q.replace(/[\s().\-/]/g, '');
    return base.filter((a) => {
      if (q) {
        const hit = [a.refNo, a.company.name, a.nameChange.proposed1, a.nameChange.proposed2, a.nameChange.proposed3]
          .some((v) => (v || '').toLowerCase().includes(q))
          || (qKey && (a.company.regNoKey || '').toLowerCase().includes(qKey));
        if (!hit) return false;
      }
      if (filters.status && a.status !== filters.status) return false;
      if (filters.type && a.company.type !== filters.type) return false;
      if (filters.from && (a.applicationDate || '') < filters.from) return false;
      if (filters.to && (a.applicationDate || '') > filters.to) return false;
      return true;
    });
  }, [base, filters]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageNo = Math.min(page, pages);
  const rows = filtered.slice((pageNo - 1) * PAGE_SIZE, pageNo * PAGE_SIZE);
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const statusOptions = group || STATUSES;

  const doExport = (list, label) => {
    if (list.length === 0) { toast.error('There are no records to export.'); return; }
    try {
      const n = exportApplications(list, label);
      toast.success(`Exported ${n} record${n === 1 ? '' : 's'} to Excel.`);
    } catch (err) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const confirmDelete = async () => {
    if (!current) { toast.error('Select who you are working as before deleting.'); return; }
    setBusy(true);
    try {
      await softDeleteApplication(toDelete, current);
      toast.success('Application deleted. It can be restored from "Show deleted records".');
      setToDelete(null);
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const restore = async (a) => {
    if (!current) { toast.error('Select who you are working as before restoring.'); return; }
    try { await restoreApplication(a, current); toast.success('Application restored.'); } catch (err) { toast.error(err.message); }
  };

  if (loading) return <Spinner label="Loading records…" />;
  if (error) return <ErrorState error={error} title="Could not load records" />;

  return (
    <div className="stack">
      {intro && <p className="muted">{intro}</p>}
      <section className="glass" aria-label={title}>
        <form className="toolbar" onSubmit={(e) => e.preventDefault()} role="search">
          <div className="field grow">
            <label htmlFor="f-q">Search</label>
            <div className="search-box">
              <Search size={16} aria-hidden="true" />
              <input id="f-q" type="text" value={filters.q} onChange={set('q')} placeholder="Company name, registration number or proposed name" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="f-status">Status</label>
            <select id="f-status" value={filters.status} onChange={set('status')}>
              <option value="">All statuses</option>
              {statusOptions.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-type">Company type</label>
            <select id="f-type" value={filters.type} onChange={set('type')}>
              <option value="">All types</option>
              {runtime.companyTypes.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-from">Applied from</label>
            <input id="f-from" type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} />
          </div>
          <div className="field">
            <label htmlFor="f-to">Applied to</label>
            <input id="f-to" type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} />
          </div>
        </form>

        <div className="row between toolbar-actions">
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={() => { setFilters(NO_FILTERS); setPage(1); }} disabled={!isFiltered}>Clear Filters</button>
            <label className="check"><input type="checkbox" checked={showDeleted} onChange={(e) => { setShowDeleted(e.target.checked); setPage(1); }} /> Show deleted records</label>
          </div>
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={() => doExport(filtered, isFiltered ? 'filtered' : exportLabel)}>
              <Download size={15} aria-hidden="true" /> Export {isFiltered ? 'filtered' : 'these'} to Excel
            </button>
            {(isFiltered || group) && (
              <button type="button" className="btn btn-sm" onClick={() => doExport(applications, 'all')}>
                <Download size={15} aria-hidden="true" /> Export all records
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState title={isFiltered ? 'No records match your filters' : showDeleted ? 'No deleted records' : 'No applications found'}>
            {isFiltered ? 'Try changing or clearing the filters.' : !showDeleted && (<>Create one with <Link to="/new">New F03 Filing</Link>.</>)}
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                {companies ? (
                  <tr><th>Company Name</th><th>Registration No.</th><th>Type</th><th>Incorporated</th><th>Contact Person</th><th>Status</th><th>Actions</th></tr>
                ) : (
                  <tr>
                    <th>Ref</th><th>Company Name</th><th>Registration No.</th><th>Proposed New Name</th>
                    <th>Application Date</th><th>ROC Submission</th><th>Status</th><th>Actions</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className={a.deleted ? 'row-deleted' : ''}>
                    {!companies && <td data-label="Ref">{a.refNo || '—'}</td>}
                    <td data-label="Company">{a.company.name || '(no name)'}</td>
                    <td data-label="Reg. No.">{a.company.regNo || '—'}</td>
                    {companies ? (
                      <>
                        <td data-label="Type">{a.company.type || '—'}</td>
                        <td data-label="Incorporated">{fmtDate(a.company.incorporationDate)}</td>
                        <td data-label="Contact">{a.company.contactName || '—'}</td>
                      </>
                    ) : (
                      <>
                        <td data-label="Proposed name">{a.nameChange.proposed1 || '—'}</td>
                        <td data-label="Applied">{fmtDate(a.applicationDate)}</td>
                        <td data-label="Submitted">{fmtDate(a.roc.submissionDate)}</td>
                      </>
                    )}
                    <td data-label="Status"><StatusBadge status={a.status} /></td>
                    <td data-label="Actions">
                      <div className="row actions-cell">
                        {a.deleted ? (
                          <button type="button" className="btn btn-sm" onClick={() => restore(a)}><RotateCcw size={14} aria-hidden="true" /> Restore</button>
                        ) : (
                          <>
                            <Link className="btn btn-sm" to={`/applications/${a.id}`} aria-label={`View ${a.company.name}`}><Eye size={14} aria-hidden="true" /> View</Link>
                            <Link className="btn btn-sm" to={`/applications/${a.id}/edit`} aria-label={`Edit ${a.company.name}`}><Pencil size={14} aria-hidden="true" /> Edit</Link>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setToDelete(a)} aria-label={`Delete ${a.company.name}`}><Trash2 size={14} aria-hidden="true" /> Delete</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={pageNo} pages={pages} total={filtered.length} onPage={setPage} />
      </section>

      {toDelete && (
        <ConfirmDialog
          title="Delete application"
          message={`Are you sure you want to delete this F03 application${toDelete.company.name ? ` for "${toDelete.company.name}"` : ''}? It will be hidden from all lists but can be restored.`}
          confirmLabel="Confirm Delete"
          danger
          busy={busy}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
