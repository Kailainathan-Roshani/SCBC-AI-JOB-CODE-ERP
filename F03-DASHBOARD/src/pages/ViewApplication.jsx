import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, FileText, Pencil, Trash2 } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { changeStatus, softDeleteApplication, subscribeApplicationHistory } from '../services/applicationsService';
import { getFile } from '../services/documentStore';
import { DOC_CATEGORIES, PROGRESS_STEPS, STAGE_RANK, STATUSES, statusLabel } from '../utils/constants';
import { fmtDate, fmtDateTime, fmtMoney, fmtSize, show } from '../utils/format';
import { toFormState } from '../utils/model';
import { validateApplication } from '../utils/validators';
import { ConfirmDialog, EmptyState, ErrorState, Spinner, StatusBadge } from '../components/ui';

const Item = ({ label, children }) => (<div className="kv"><dt>{label}</dt><dd>{children}</dd></div>);

function Progress({ status }) {
  const idx = PROGRESS_STEPS.indexOf(status);
  const current = idx >= 0 ? idx : STAGE_RANK[status] === 4 ? PROGRESS_STEPS.indexOf('Submitted to ROC') : 0;
  return (
    <>
      <div className="stages" role="list" aria-label="Application progress">
        {PROGRESS_STEPS.map((s, i) => {
          const done = i < current || status === 'Completed';
          const cls = done ? 'done' : i === current ? 'current' : '';
          return <div key={s} role="listitem" className={`stage ${cls}`} aria-current={i === current ? 'step' : undefined}>{s}</div>;
        })}
      </div>
      {(status === 'Rejected' || status === 'Resubmission Required') && (
        <p className="notice">This application is currently <strong>{status}</strong> after submission to the ROC. See staff remarks below.</p>
      )}
    </>
  );
}

export default function ViewApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { all, loading, error, current } = useApplications();
  const [hist, setHist] = useState(null);
  const [histError, setHistError] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [problems, setProblems] = useState([]);

  const app = all.find((a) => a.id === id);

  useEffect(() => subscribeApplicationHistory(id, setHist, setHistError), [id]);
  useEffect(() => { if (app) setNewStatus(app.status); }, [app?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Spinner label="Loading application…" />;
  if (error) return <ErrorState error={error} />;
  if (!app) return <EmptyState title="Application not found"><Link to="/records">Back to records</Link></EmptyState>;

  async function previewDoc(d) {
    try {
      const blob = await getFile(app.id, d.id);
      if (!(blob instanceof Blob)) { toast.error('This file is not stored on this computer. Documents stay in the browser they were attached from.'); return; }
      const url = URL.createObjectURL(new Blob([blob], { type: d.type }));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) { toast.error(`Could not open the file: ${err.message}`); }
  }

  async function updateStatus() {
    setProblems([]);
    if (!current) { toast.error('Select who you are working as before changing the status.'); return; }
    if (newStatus === app.status) return;
    if (newStatus !== 'Draft') {
      const errs = validateApplication({ ...toFormState(app), status: newStatus, documents: app.documents }, { mode: 'filing' });
      const msgs = Object.values(errs);
      if (msgs.length) { setProblems(msgs); toast.error(`Cannot change to "${newStatus}" yet.`); return; }
    }
    setBusy(true);
    try { await changeStatus(app, newStatus, current); toast.success(`Status changed to "${newStatus}".`); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }

  async function doDelete() {
    if (!current) { toast.error('Select who you are working as before deleting.'); return; }
    setBusy(true);
    try { await softDeleteApplication(app, current); toast.success('Application deleted.'); navigate('/records'); } catch (err) { toast.error(err.message); setBusy(false); }
  }

  const c = app.company; const n = app.nameChange; const r = app.roc; const rm = app.remarks;
  const docsBy = (key) => app.documents.filter((d) => d.category === key);

  return (
    <div className="stack">
      <div className="row between">
        <Link to="/records" className="btn btn-sm"><ArrowLeft size={15} aria-hidden="true" /> Back to records</Link>
        <div className="row">
          <Link to={`/applications/${app.id}/edit`} className="btn btn-sm"><Pencil size={14} aria-hidden="true" /> Edit</Link>
          <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} aria-hidden="true" /> Delete</button>
        </div>
      </div>

      {app.deleted && <div className="notice" role="alert">This application is deleted. Restore it from All Company Records → “Show deleted records”.</div>}

      <section className="glass">
        <div className="row between">
          <div><h2>{c.name || '(no company name)'}</h2><p className="muted">{app.refNo ? `${app.refNo} · ` : ''}→ {n.proposed1 || 'no proposed name yet'} · {c.regNo || 'no registration number'}</p></div>
          <StatusBadge status={app.status} />
        </div>
        <Progress status={app.status} />
        <div className="row status-update">
          <div className="field grow">
            <label htmlFor="new-status">Update status</label>
            <select id="new-status" value={newStatus} onChange={(e) => { setNewStatus(e.target.value); setProblems([]); }}>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
          </div>
          <button type="button" className="btn btn-gold" disabled={busy || !current || newStatus === app.status} onClick={updateStatus}>Update Status</button>
        </div>
        {problems.length > 0 && (
          <div className="notice" role="alert">
            <strong>The status was not changed. Complete these first (use Edit):</strong>
            <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
      </section>

      <div className="grid g2">
        <section className="glass"><h3>Company details</h3>
          <dl className="kvs">
            <Item label="Registration number">{show(c.regNo)}</Item>
            <Item label="Company type">{show(c.type)}</Item>
            <Item label="Date of incorporation">{fmtDate(c.incorporationDate)}</Item>
            <Item label="Registered address">{show(c.address)}</Item>
            <Item label="Company secretary">{show(c.secretaryName)} · {show(c.secretaryPhone)}</Item>
            <Item label="Contact person">{show(c.contactName)} · {show(c.contactPhone)}</Item>
            <Item label="Contact email">{show(c.contactEmail)}</Item>
            <Item label="Application date">{fmtDate(app.applicationDate)}</Item>
            <Item label="Reference no.">{show(app.refNo)}</Item>
            <Item label="Created by">{app.createdBy ? `${app.createdBy.name} (${app.createdBy.id})` : 'Not recorded'} · {fmtDateTime(app.createdAt)}</Item>
            <Item label="Last updated by">{app.updatedBy ? `${app.updatedBy.name} (${app.updatedBy.id})` : 'Not recorded'} · {fmtDateTime(app.updatedAt)}</Item>
          </dl>
        </section>
        <section className="glass"><h3>Name change information</h3>
          <dl className="kvs">
            <Item label="Proposed name 1">{show(n.proposed1)}</Item>
            <Item label="Proposed name 2">{show(n.proposed2)}</Item>
            <Item label="Proposed name 3">{show(n.proposed3)}</Item>
            <Item label="Reason">{show(n.reason)}</Item>
            <Item label="ROC prior approval">{fmtDate(n.priorApprovalDate)} · ref {show(n.priorApprovalRef)}</Item>
            <Item label="Special resolution">{fmtDate(n.specialResolutionDate)} · {show(n.specialResolutionDetails)}</Item>
          </dl>
        </section>
      </div>

      <section className="glass"><h3>Directors ({app.directors.length})</h3>
        {app.directors.length === 0 ? <p className="muted">No directors recorded.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Name</th><th>NIC</th><th>Residential address</th><th>Contact</th></tr></thead>
            <tbody>{app.directors.map((d, i) => (<tr key={i}><td>{show(d.name)}</td><td>{show(d.nic)}</td><td>{show(d.address)}</td><td>{show(d.phone)}</td></tr>))}</tbody>
          </table></div>
        )}
      </section>

      <section className="glass"><h3>ROC submission information</h3>
        <dl className="kvs kvs-3">
          <Item label="Submission date">{fmtDate(r.submissionDate)}</Item>
          <Item label="Receipt / reference">{show(r.receiptNo)}</Item>
          <Item label="Filing fee (record only)">{fmtMoney(r.filingFee)}</Item>
          <Item label="Fee payment status">{show(r.feeStatus)}</Item>
          <Item label="Approval date">{fmtDate(r.approvalDate)}</Item>
          <Item label="New certificate received">{show(r.certReceived)} {r.certReceived === 'Yes' && `(${fmtDate(r.certReceivedDate)})`}</Item>
          <Item label="Public notice date">{fmtDate(r.publicNoticeDate)}</Item>
          <Item label="Public notice evidence">{show(r.publicNoticeEvidence)}</Item>
        </dl>
      </section>

      <section className="glass"><h3>Uploaded documents ({app.documents.length})</h3>
        {app.documents.length === 0 ? <p className="muted">No documents attached.</p> : DOC_CATEGORIES.map(({ key, label }) => docsBy(key).length > 0 && (
          <div key={key} className="doc-group"><strong>{label}</strong>
            <ul className="doc-list">{docsBy(key).map((d) => (
              <li key={d.id}><FileText size={16} aria-hidden="true" /><span className="doc-name">{d.fileName}</span><small>{fmtSize(d.size)}{d.uploadedBy?.name ? ` · ${d.uploadedBy.name}` : ''}</small>
                <button type="button" className="btn btn-sm" onClick={() => previewDoc(d)}><Eye size={13} aria-hidden="true" /> Preview</button></li>
            ))}</ul>
          </div>
        ))}
        <small className="muted">Files are stored only in the browser they were attached from.</small>
      </section>

      <section className="glass"><h3>Staff remarks</h3>
        <dl className="kvs">
          <Item label="Internal remarks">{show(rm.internal)}</Item>
          <Item label="Rejection reason">{show(rm.rejectionReason)}</Item>
          <Item label="Correction details">{show(rm.correctionDetails)}</Item>
          <Item label="Resubmission notes">{show(rm.resubmissionNotes)}</Item>
        </dl>
      </section>

      <section className="glass"><h3>Application history</h3>
        {histError ? <ErrorState error={histError} title="Could not load history" /> : hist === null ? <Spinner label="Loading history…" /> : hist.length === 0 ? <p className="muted">No history recorded.</p> : (
          <ul className="timeline">
            {hist.map((h) => (
              <li key={h.id}>
                <div>{h.description}</div>
                {(h.previousStatus || h.newStatus) && <div className="row">{h.previousStatus ? <StatusBadge status={h.previousStatus} /> : null}{h.previousStatus && h.newStatus ? '→' : null}{h.newStatus ? <StatusBadge status={h.newStatus} /> : null}</div>}
                <small>{h.staffName ? `${h.staffName} · ` : ''}{fmtDateTime(h.createdAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>

      {confirmDelete && (
        <ConfirmDialog title="Delete application" message="Are you sure you want to delete this F03 application? It will be hidden from all lists but can be restored."
          confirmLabel="Confirm Delete" danger busy={busy} onCancel={() => setConfirmDelete(false)} onConfirm={doDelete} />
      )}
    </div>
  );
}
