import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Save, Send, Trash2 } from 'lucide-react';
import { runtime, statusLabel, FEE_STATUSES, NOTICE_EVIDENCE_STATUSES, STATUSES, YES_NO } from '../utils/constants';
import { emptyApplication, emptyDirector, toFormState, toPayload } from '../utils/model';
import { normalizeRegNo, todayStr, validateApplication } from '../utils/validators';
import { isRegNoTaken, newApplicationId, saveApplication } from '../services/applicationsService';
import { Field } from '../components/ui';
import { useApplications } from '../services/ApplicationsContext';
import DocumentsSection from '../components/DocumentsSection';

const SECTIONS = [['sec-a', 'A · Company'], ['sec-b', 'B · Name change'], ['sec-c', 'C · Directors'], ['sec-d', 'D · ROC'], ['sec-e', 'E · Documents'], ['sec-f', 'F · Remarks']];

/** New filing (initial = null) or edit (initial = saved application). */
export default function ApplicationForm({ initial = null }) {
  const navigate = useNavigate();
  const { current } = useApplications();
  const editing = Boolean(initial);
  const [form, setForm] = useState(() => (initial ? toFormState(initial) : emptyApplication()));
  const [docs, setDocs] = useState(() => (initial ? initial.documents.map((d) => ({ ...d })) : []));
  const [attempted, setAttempted] = useState(null); // null | 'draft' | 'filing' – errors show after the first attempt
  const [dupKey, setDupKey] = useState(null);
  const [saving, setSaving] = useState(false);
  const [appId] = useState(() => {
    if (initial) return initial.id;
    try { return newApplicationId(); } catch { return crypto.randomUUID(); }
  });
  const today = todayStr();

  const liveDocs = useMemo(() => docs.filter((d) => !d.removed), [docs]);
  const regKey = normalizeRegNo(form.company.regNo);

  const errors = useMemo(() => {
    if (!attempted) return {};
    const e = validateApplication({ ...form, documents: liveDocs }, { mode: attempted });
    if (dupKey && dupKey === regKey && !e['company.regNo']) e['company.regNo'] = 'Another application already uses this registration number.';
    return e;
  }, [attempted, form, liveDocs, dupKey, regKey]);

  const setVal = (section, key, value) => setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }));
  const setDirector = (i, key, value) => setForm((f) => ({ ...f, directors: f.directors.map((d, j) => (j === i ? { ...d, [key]: value } : d)) }));
  const addDirector = () => setForm((f) => ({ ...f, directors: [...f.directors, emptyDirector()] }));
  const removeDirector = (i) => setForm((f) => ({ ...f, directors: f.directors.filter((_, j) => j !== i) }));

  const f = (section, key, label, props = {}) => (
    <Field
      id={`${section}-${key}`} label={label} value={form[section][key]}
      onChange={(v) => setVal(section, key, v)} error={errors[`${section}.${key}`]}
      {...(props.type === 'date' ? { max: today } : {})} {...props}
    />
  );

  async function checkDuplicate() {
    if (!regKey) return false;
    try {
      const taken = await isRegNoTaken(regKey, editing ? initial.id : null);
      setDupKey(taken ? regKey : null);
      return taken;
    } catch (err) {
      toast.error(`Could not check for duplicate registration numbers: ${err.message}`);
      return null; // unknown
    }
  }

  async function submit(mode) {
    if (!current) { toast.error('Select who you are working as (bottom of the sidebar) before saving.'); return; }
    setAttempted(mode);
    const data = { ...form, status: mode === 'draft' ? 'Draft' : form.status, documents: liveDocs };
    const errs = validateApplication(data, { mode });
    const taken = errs['company.regNo'] || !regKey ? false : await checkDuplicate();
    if (taken === null) return; // could not verify – do not risk saving a duplicate
    if (taken) errs['company.regNo'] = 'Another application already uses this registration number.';

    const count = Object.keys(errs).length;
    if (count) {
      toast.error(`Please fix ${count} problem${count === 1 ? '' : 's'} before saving. Your entries have been kept.`);
      setTimeout(() => {
        const el = document.querySelector('[aria-invalid="true"], .doc-card.has-error, .group-error');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (el && 'focus' in el) el.focus({ preventScroll: true });
      }, 50);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveApplication({ id: appId, before: editing ? initial : null, form: data, docs, staff: current });
      toast.success(mode === 'draft' ? 'Draft saved.' : editing ? 'Application updated.' : 'F03 filing saved.');
      navigate(`/applications/${saved}`);
    } catch (err) {
      toast.error(`Save failed: ${err.message}`, { duration: 8000 });
    } finally {
      setSaving(false);
    }
  }

  const showDraftButton = !editing || initial.status === 'Draft';

  return (
    <form className="stack" noValidate onSubmit={(e) => e.preventDefault()}>
      <nav className="steps" aria-label="Form sections">
        {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{label}</a>)}
      </nav>
      <p className="muted"><span className="req">*</span> required for <strong>Save Filing</strong>. <strong>Save as Draft</strong> only needs the current company name.</p>

      <section className="glass">
        <div className="grid g2">
          <Field id="status" type="plainselect" label="Application status" options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))} value={form.status}
            onChange={(v) => setForm((x) => ({ ...x, status: v }))} error={errors.status}
            hint="Set the current stage manually. Required details and documents depend on the stage you choose." />
        </div>
      </section>

      <section className="glass" id="sec-a" aria-labelledby="a-h">
        <h2 id="a-h">Section A – Company Details</h2>
        <div className="grid g2">
          {f('company', 'name', 'Current Company Name', { required: true, placeholder: 'ABC (Pvt) Ltd' })}
          <Field id="company-regNo" label="Company Registration Number" required value={form.company.regNo} placeholder="PV 12345"
            onChange={(v) => setVal('company', 'regNo', v)} onBlur={checkDuplicate} error={errors['company.regNo']} />
          {f('company', 'incorporationDate', 'Date of Incorporation', { type: 'date' })}
          {f('company', 'type', 'Company Type', { type: 'select', options: runtime.companyTypes, required: true })}
        </div>
        {f('company', 'address', 'Registered Address', { type: 'textarea', rows: 2, required: true })}
        <div className="grid g2">
          {f('company', 'secretaryName', 'Company Secretary Name')}
          {f('company', 'secretaryPhone', 'Company Secretary Phone Number', { type: 'tel', placeholder: '011 234 5678' })}
          {f('company', 'contactName', 'Contact Person Name')}
          {f('company', 'contactPhone', 'Contact Person Phone Number', { type: 'tel', placeholder: '077 123 4567' })}
          {f('company', 'contactEmail', 'Contact Person Email Address', { type: 'email' })}
        </div>
      </section>

      <section className="glass" id="sec-b" aria-labelledby="b-h">
        <h2 id="b-h">Section B – Name Change Details</h2>
        <div className="notice">Proposed names are only records. Availability of a name is decided by the ROC and is never assumed here.</div>
        <div className="grid g3">
          {f('nameChange', 'proposed1', 'Proposed New Company Name 1', { required: true, placeholder: 'XYZ (Pvt) Ltd' })}
          {f('nameChange', 'proposed2', 'Proposed New Company Name 2')}
          {f('nameChange', 'proposed3', 'Proposed New Company Name 3')}
        </div>
        {f('nameChange', 'reason', 'Reason for Name Change', { type: 'textarea', rows: 2, required: true })}
        <div className="grid g2">
          {f('nameChange', 'priorApprovalDate', 'Date of ROC Prior Written Approval', { type: 'date' })}
          {f('nameChange', 'priorApprovalRef', 'ROC Prior Approval Reference Number')}
          {f('nameChange', 'specialResolutionDate', 'Date of Special Resolution', { type: 'date' })}
          {f('nameChange', 'specialResolutionDetails', 'Special Resolution Reference / Details')}
        </div>
      </section>

      <section className="glass" id="sec-c" aria-labelledby="c-h">
        <div className="row between"><h2 id="c-h">Section C – Directors Details</h2>
          <button type="button" className="btn btn-sm" onClick={addDirector}><Plus size={15} aria-hidden="true" /> Add Director</button>
        </div>
        {errors.directors && <p className="err group-error" role="alert" tabIndex={-1}>{errors.directors}</p>}
        {form.directors.length === 0 && <p className="muted">No directors added yet. At least one is needed for Save Filing.</p>}
        {form.directors.map((d, i) => (
          <fieldset key={i} className="director">
            <legend>Director {i + 1}</legend>
            <div className="grid g2">
              <Field id={`dir-${i}-name`} label="Director Full Name" required value={d.name} onChange={(v) => setDirector(i, 'name', v)} error={errors[`directors.${i}.name`]} />
              <Field id={`dir-${i}-nic`} label="NIC Number" required value={d.nic} placeholder="199012345678 or 901234567V" onChange={(v) => setDirector(i, 'nic', v)} error={errors[`directors.${i}.nic`]} />
              <Field id={`dir-${i}-phone`} label="Contact Number (optional)" type="tel" value={d.phone} onChange={(v) => setDirector(i, 'phone', v)} error={errors[`directors.${i}.phone`]} />
            </div>
            <Field id={`dir-${i}-address`} label="Residential Address" type="textarea" rows={2} required value={d.address} onChange={(v) => setDirector(i, 'address', v)} error={errors[`directors.${i}.address`]} />
            <button type="button" className="btn btn-sm btn-danger" onClick={() => removeDirector(i)} aria-label={`Remove director ${i + 1}`}><Trash2 size={14} aria-hidden="true" /> Remove Director</button>
          </fieldset>
        ))}
      </section>

      <section className="glass" id="sec-d" aria-labelledby="d-h">
        <h2 id="d-h">Section D – ROC Submission Details</h2>
        <p className="muted">Manual record-keeping only. No payment is processed by this application.</p>
        <div className="grid g2">
          {f('roc', 'submissionDate', 'ROC Submission Date', { type: 'date' })}
          {f('roc', 'receiptNo', 'ROC Receipt / Reference Number')}
          {f('roc', 'filingFee', 'ROC Filing Fee (optional, LKR)', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
          {f('roc', 'feeStatus', 'Fee Payment Status', { type: 'plainselect', options: FEE_STATUSES })}
          {f('roc', 'approvalDate', 'ROC Approval Date', { type: 'date' })}
          {f('roc', 'certReceived', 'New Certificate Received', { type: 'plainselect', options: YES_NO })}
          {f('roc', 'certReceivedDate', 'New Certificate Received Date', { type: 'date' })}
          {f('roc', 'publicNoticeDate', 'Public Notice Date', { type: 'date' })}
          {f('roc', 'publicNoticeEvidence', 'Public Notice Evidence Status', { type: 'plainselect', options: NOTICE_EVIDENCE_STATUSES })}
        </div>
      </section>

      <section className="glass" id="sec-e" aria-labelledby="e-h">
        <h2 id="e-h">Section E – Document Management</h2>
        <DocumentsSection appId={appId} docs={docs} setDocs={setDocs} status={form.status} errors={errors} />
      </section>

      <section className="glass" id="sec-f" aria-labelledby="f-h">
        <h2 id="f-h">Section F – Staff Remarks</h2>
        <p className="muted">Internal record-keeping only.</p>
        <div className="grid g2">
          {f('remarks', 'internal', 'Internal Staff Remarks', { type: 'textarea' })}
          {f('remarks', 'rejectionReason', 'Rejection Reason', { type: 'textarea' })}
          {f('remarks', 'correctionDetails', 'Correction Details', { type: 'textarea' })}
          {f('remarks', 'resubmissionNotes', 'Resubmission Notes', { type: 'textarea' })}
        </div>
      </section>

      <div className="form-actions">
        <button type="button" className="btn" disabled={saving} onClick={() => navigate(editing ? `/applications/${initial.id}` : '/records')}>Cancel</button>
        {showDraftButton && (
          <button type="button" className="btn" disabled={saving || !current} onClick={() => submit('draft')}><Save size={16} aria-hidden="true" /> Save as Draft</button>
        )}
        <button type="button" className="btn btn-gold" disabled={saving || !current} title={current ? undefined : 'Select who you are working as first'} onClick={() => submit('filing')}>
          <Send size={16} aria-hidden="true" /> {saving ? 'Saving…' : editing ? 'Save Changes' : 'Save Filing'}
        </button>
      </div>
    </form>
  );
}
