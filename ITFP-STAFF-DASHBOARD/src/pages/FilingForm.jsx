import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getFiling, saveFiling, getRule, getSettings, listDocs, listNotes, addNote, uploadDoc, deleteDocument, docUrl, setStatus, DEFAULT_SETTINGS } from '../lib/db.js';
import { computeTax, grossOf } from '../lib/tax.js';
import { completionBlockers, validateFiling, validTin, validNic, validEmail, validPhone, normalizeNic } from '../lib/validators.js';
import { DOC_CATEGORIES, INCOME_FIELDS, isLocked, ruleKey } from '../lib/workflow.js';
import { fmt, c } from '../lib/money.js';
import { Field, MoneyInput, StatusBadge, Loading, useUI, ts } from '../components/UI.jsx';

const STEPS = ['Customer', 'Employment', 'Income', 'Deductions & Reliefs', 'Tax Calculation', 'Documents', 'Review & Submit'];
const newEmployer = () => ({ id: Math.random().toString(36).slice(2) + Date.now().toString(36), name: '', tin: '', designation: '', period: 'Full Year', start: '', end: '', epfNo: '',
  income: {}, epfEmployee: '', etfEmployer: '', otherDeductions: '', apit: '' });

export default function FilingForm() { const { id } = useParams(); return <Inner key={id} id={id} />; }

function derive(f, rule) {
  const t = computeTax(f, rule);
  if (t.missingRule) return { taxCalc: null, ruleVerified: false, taxPayableCents: 0, balanceCents: 0, refundCents: 0, employerNames: (f.employers || []).map((e) => e.name).filter(Boolean).join(' | ') };
  return { taxCalc: t, ruleVerified: t.verified, taxPayableCents: t.taxPayable, balanceCents: t.balance, refundCents: t.refund,
    employerNames: (f.employers || []).map((e) => e.name).filter(Boolean).join(' | ') };
}

function Inner({ id }) {
  const { toast, confirm } = useUI();
  const [sp, setSp] = useSearchParams(); const step = Math.min(7, Math.max(1, Number(sp.get('step')) || 1));
  const [f, setF] = useState(null); const [rule, setRule] = useState(null); const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [docs, setDocs] = useState([]); const [notes, setNotes] = useState([]); const [save, setSave] = useState('idle'); const [err, setErr] = useState(null);
  const last = useRef(null); const ruleRef = useRef(null); ruleRef.current = rule;

  const reload = useCallback(async () => {
    const [d, n, fl] = await Promise.all([listDocs(id), listNotes(id), getFiling(id)]); setDocs(d); setNotes(n);
    setF((p) => (p ? { ...p, status: fl.status, completedAt: fl.completedAt, filedAt: fl.filedAt, docCounts: fl.docCounts, filingReference: fl.filingReference } : p));
  }, [id]);
  useEffect(() => {
    (async () => {
      const fl = await getFiling(id); if (!fl) return setErr('Filing not found.');
      const [r, s, d, n] = await Promise.all([getRule(fl.assessmentYear), getSettings(), listDocs(id), listNotes(id)]);
      if (!fl.employers?.length) fl.employers = [newEmployer()];
      last.current = JSON.stringify(editable(fl)); setF(fl); setRule(r); setSettings(s); setDocs(d); setNotes(n);
    })().catch((e) => setErr(e.message));
  }, [id]);

  const locked = f ? isLocked(f.status) : true;
  // Debounced auto-save: only writes when editable content actually changed.
  useEffect(() => {
    if (!f || locked) return undefined;
    const json = JSON.stringify(editable(f)); if (json === last.current) return undefined;
    setSave('saving');
    const t = setTimeout(async () => {
      try { await saveFiling(id, { ...f, ...derive(f, ruleRef.current) }); last.current = json; setSave('saved'); } catch (e) { setSave('failed'); }
    }, 1200);
    return () => clearTimeout(t);
  }, [f, locked, id]);
  useEffect(() => {
    const h = (e) => { if (save === 'saving') { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
  }, [save]);

  if (err) return <div className="notice bad">{err}</div>;
  if (!f) return <Loading />;
  const upd = (fn) => setF((p) => { const n = structuredClone(p); fn(n); return n; });
  const calc = computeTax(f, rule);
  const blockers = completionBlockers(f, rule, settings, f.docCounts || {});
  const go = (n) => setSp({ step: String(n) });
  const T = (k, label) => <Field key={k} label={label}><input value={f[k] ?? ''} onChange={(e) => upd((n) => { n[k] = e.target.value; })} /></Field>;

  const changeStatus = async (to, extra = {}) => {
    if (['Completed', 'Filed'].includes(to) && !(await confirm(`Move this filing to "${to}"? This locks normal editing.`))) return;
    try { await setStatus(id, to, extra); toast(`Status set to ${to}.`, 'success'); await reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const complete = () => (blockers.length ? toast('Resolve the listed blockers first.', 'error') : changeStatus('Completed'));
  const markFiled = async () => {
    const ref = window.prompt('Filing reference number (leave blank if not available yet):', f.filingReference || '');
    if (ref === null) return; changeStatus('Filed', { filingReference: ref.trim() });
  };

  return (
    <>
      <div className="row between"><div><h1>{f.fullName}</h1><p style={{ margin: 0 }}>TIN {f.tin} · {f.assessmentYear} · <StatusBadge s={f.status} /> {locked && <span className="badge gold">🔒 Locked</span>}</p></div>
        <div className="savestate"><span className={'savestate ' + save}>{{ idle: '', saving: 'Saving…', saved: 'Saved successfully', failed: 'Save failed' }[save]}</span>
          {save === 'failed' && <button className="btn btn-sm" style={{ marginLeft: 8 }} onClick={() => setF({ ...f })}>Retry</button>}</div></div>
      <div className="progress"><div style={{ width: `${(step / 7) * 100}%` }} /></div>
      <div className="steps">{STEPS.map((s, i) => <button key={s} className={step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''} onClick={() => go(i + 1)}>{i + 1}. {s}</button>)}</div>
      {!rule && <div className="notice bad">No tax rule exists for {f.assessmentYear}. Add one in Settings before calculating.</div>}
      {rule && !rule.verified && <div className="notice">Tax rules for {f.assessmentYear} are not verified. Calculations are drafts and filing completion is blocked.</div>}
      <div className="notice" style={{ display: calc.missingRule ? 'none' : 'block' }}>
        <strong>Live summary:</strong> Gross {fmt(calc.grossEmployment || 0)} · Taxable {fmt(calc.taxable || 0)} · Tax {fmt(calc.taxPayable || 0)} · APIT {fmt(calc.apit || 0)} ·{' '}
        {calc.position === 'REFUND' ? `Refund ${fmt(calc.refund)}` : calc.position === 'PAYABLE' ? `Balance payable ${fmt(calc.balanceDue)}` : 'No Balance Tax'}</div>

      <fieldset disabled={locked && step !== 6 && step !== 7}>
        {step === 1 && <div className="glass"><h2>Customer Details</h2><div className="grid g2">
          {T('fullName', 'Full Name *')}
          <Field label="NIC *" error={validNic(f.nic) ? null : 'Invalid NIC'}><input value={f.nic} onChange={(e) => upd((n) => { n.nic = normalizeNic(e.target.value); })} /></Field>
          <Field label="TIN (fixed after creation)" error={validTin(f.tin, settings.tinPattern) ? null : 'Invalid TIN'}><input value={f.tin} disabled /></Field>
          <Field label="Assessment Year (fixed)"><input value={f.assessmentYear} disabled /></Field>
          <Field label="Phone" error={validPhone(f.phone) ? null : 'Invalid phone number'}><input value={f.phone ?? ''} onChange={(e) => upd((n) => { n.phone = e.target.value; })} /></Field>
          <Field label="Email" error={validEmail(f.email) ? null : 'Invalid email address'}><input value={f.email ?? ''} onChange={(e) => upd((n) => { n.email = e.target.value; })} /></Field>
          {T('address', 'Permanent Address')}
          <Field label="Marital Status"><select value={f.marital} onChange={(e) => upd((n) => { n.marital = e.target.value; })}><option>Single</option><option>Married</option><option>Other / Not Specified</option></select></Field>
        </div></div>}

        {step === 2 && <>{f.employers.map((e, i) => <div className="glass" key={e.id}>
          <div className="row between"><h2>Employer {i + 1}</h2>{f.employers.length > 1 && <button className="btn btn-sm btn-danger" onClick={async () => { if (await confirm('Remove this employer and its income details?')) upd((n) => { n.employers.splice(i, 1); }); }}>Remove</button>}</div>
          <div className="grid g2">
            <Field label="Employer Name *" error={e.name.trim() ? null : 'Required'}><input value={e.name} onChange={(x) => upd((n) => { n.employers[i].name = x.target.value; })} /></Field>
            {[['tin', 'Employer TIN'], ['designation', 'Designation / Job Position'], ['epfNo', 'EPF Number']].map(([k, l]) => <Field key={k} label={l}><input value={e[k]} onChange={(x) => upd((n) => { n.employers[i][k] = x.target.value; })} /></Field>)}
            <Field label="Employment Period"><select value={e.period} onChange={(x) => upd((n) => { n.employers[i].period = x.target.value; })}><option>Full Year</option><option>Partial Year</option></select></Field>
            {e.period === 'Partial Year' && <>
              <Field label="Start Date"><input type="date" value={e.start} onChange={(x) => upd((n) => { n.employers[i].start = x.target.value; })} /></Field>
              <Field label="End Date" error={e.start && e.end && e.start > e.end ? 'End date must be after start date' : null}><input type="date" value={e.end} onChange={(x) => upd((n) => { n.employers[i].end = x.target.value; })} /></Field></>}
          </div></div>)}
          <button className="btn" onClick={() => upd((n) => { n.employers.push(newEmployer()); })}>+ Add another employer</button></>}

        {step === 3 && <>{f.employers.map((e, i) => <div className="glass" key={e.id}>
          <h2>{e.name || `Employer ${i + 1}`} – Income</h2><div className="grid g3">
            {INCOME_FIELDS.map(([k, l]) => <MoneyInput key={k} label={l} value={e.income?.[k]} onChange={(v) => upd((n) => { n.employers[i].income = { ...n.employers[i].income, [k]: v }; })} />)}</div>
          <div className="calc-row total"><span>Total Gross Employment Income</span><span>{fmt(grossOf(e))}</span></div>
          <div className="grid g3" style={{ marginTop: '1rem' }}>
            <MoneyInput label="Employee EPF Contribution" value={e.epfEmployee} onChange={(v) => upd((n) => { n.employers[i].epfEmployee = v; })} />
            <MoneyInput label="Employer ETF Contribution" value={e.etfEmployer} onChange={(v) => upd((n) => { n.employers[i].etfEmployer = v; })} />
            <MoneyInput label="Other Deductions" value={e.otherDeductions} onChange={(v) => upd((n) => { n.employers[i].otherDeductions = v; })} /></div>
          <small>EPF/ETF figures are recorded only; they are not treated as tax deductions unless the verified rules for the year allow it (see Step 4).</small></div>)}
          <div className="glass"><MoneyInput label="Other Assessable Income (if applicable)" value={f.otherAssessable} onChange={(v) => upd((n) => { n.otherAssessable = v; })} /></div></>}

        {step === 4 && <>
          <div className="glass"><h2>Qualifying Deductions</h2>
            {!(rule?.deductionCategories || []).length ? <p>No qualifying deduction categories are configured for {f.assessmentYear}. Add verified categories in Settings → Tax rules; until then no deduction is applied.</p> :
              <>{(f.deductions || []).map((d, i) => <div className="row" key={i}>
                <select style={{ flex: 2 }} value={d.categoryKey} onChange={(e) => upd((n) => { n.deductions[i].categoryKey = e.target.value; })}><option value="">Select category</option>
                  {rule.deductionCategories.map((k) => <option key={k.key} value={k.key}>{k.label}{k.maxCents != null ? ` (max ${fmt(k.maxCents)})` : ''}</option>)}</select>
                <div style={{ flex: 1 }}><MoneyInput label="Amount" value={d.amount} onChange={(v) => upd((n) => { n.deductions[i].amount = v; })} /></div>
                <button className="btn btn-sm btn-danger" onClick={() => upd((n) => { n.deductions.splice(i, 1); })}>×</button></div>)}
                <button className="btn" onClick={() => upd((n) => { n.deductions = [...(n.deductions || []), { categoryKey: '', amount: '' }]; })}>+ Add deduction</button></>}</div>
          <div className="glass"><h2>Personal Relief</h2><p>Applied automatically from the {f.assessmentYear} rule: <strong style={{ color: 'var(--gold)' }}>{rule ? fmt(rule.personalReliefCents) : 'n/a'}</strong></p></div>
          <div className="glass"><h2>APIT Deducted (per employer)</h2><p>Enter from the employer’s APIT/T10 certificate.</p><div className="grid g3">
            {f.employers.map((e, i) => <MoneyInput key={e.id} label={`APIT – ${e.name || 'Employer ' + (i + 1)}`} value={e.apit} onChange={(v) => upd((n) => { n.employers[i].apit = v; })} />)}
            <MoneyInput label="Other eligible tax credits / payments" value={f.otherCredits} onChange={(v) => upd((n) => { n.otherCredits = v; })} /></div></div></>}
      </fieldset>

      {step === 5 && <div className="glass"><h2>Tax Calculation Breakdown</h2>
        {calc.missingRule ? <p>No rule configured.</p> : <>
          {[['Total Gross Employment Income', calc.grossEmployment], ['Other Assessable Income', calc.otherAssessable], ['Total Statutory Income', calc.statutory],
            ['Less: Qualifying Deductions', calc.qualifying], ['Less: Personal Relief', calc.relief], ['Total Taxable Income', calc.taxable]].map(([l, v]) => <div className="calc-row" key={l}><span>{l}</span><span>{fmt(v)}</span></div>)}
          <h3 style={{ marginTop: '1rem' }}>Slab computation</h3>
          {calc.slabRows.length === 0 ? <p>No taxable income.</p> : <table><thead><tr><th>Amount in slab</th><th>Rate</th><th className="num">Tax</th></tr></thead><tbody>
            {calc.slabRows.map((r, i) => <tr key={i}><td>{fmt(r.amountCents)}</td><td>{r.rateBps / 100}%</td><td className="num">{fmt(r.taxCents)}</td></tr>)}</tbody></table>}
          <div className="calc-row"><span>Tax Payable</span><span>{fmt(calc.taxPayable)}</span></div>
          <div className="calc-row"><span>Less: APIT deducted</span><span>{fmt(calc.apit)}</span></div>
          <div className="calc-row"><span>Less: Other credits</span><span>{fmt(calc.credits)}</span></div>
          <div className="calc-row total"><span>{calc.position === 'REFUND' ? 'Potential Refund' : calc.position === 'PAYABLE' ? 'Final Balance Tax Payable' : 'No Balance Tax'}</span>
            <span>{calc.position === 'REFUND' ? fmt(calc.refund) : fmt(calc.balanceDue)}</span></div>
          {calc.warnings.map((w, i) => <div className="notice" key={i} style={{ marginTop: '.6rem' }}>{w}</div>)}
          <small>Disclaimer: calculated using the rule record for {f.assessmentYear} (source: {rule.sourceUrl}; last verified: {rule.lastVerified || 'never'}). Staff must confirm against current IRD guidance before filing.</small></>}</div>}

      {step === 6 && <DocsStep id={id} f={f} docs={docs} settings={settings} locked={locked} reload={reload} />}

      {step === 7 && <>
        <div className="glass"><h2>Review</h2>
          {blockers.length ? <div className="notice bad"><strong>Cannot complete yet:</strong><ul>{blockers.map((b, i) => <li key={i}>{b}</li>)}</ul></div> : <div className="notice" style={{ borderColor: 'var(--emerald)', color: 'var(--emerald)' }}>All completion checks passed.</div>}
          {f.filingReference && <p>Filing reference: <strong>{f.filingReference}</strong></p>}
          <p>Created {ts(f.createdAt)} · Updated {ts(f.updatedAt)} · Completed {ts(f.completedAt)} · Filed {ts(f.filedAt)}</p>
          <div className="row">
            {!locked && <button className="btn" onClick={() => changeStatus('Pending')} disabled={f.status === 'Pending'}>Mark Pending</button>}
            {!locked && <button className="btn" onClick={() => changeStatus('In Progress')} disabled={f.status === 'In Progress'}>Mark In Progress</button>}
            {!locked && <button className="btn btn-gold" onClick={complete}>Complete Filing</button>}
            {f.status === 'Completed' && <button className="btn btn-green" onClick={markFiled}>Confirm Filed with IRD</button>}
            {locked && <button className="btn" disabled title="Unlock/corrections are admin-only and run through a protected server-side process (see README).">Unlock (admin, server-side)</button>}
          </div>
          <small>Saving is not filing: “Completed” means staff finished preparation; “Filed” is set only after the actual filing is confirmed.</small></div>
        <NotesBox id={id} notes={notes} reload={reload} />
      </>}
      <div className="row" style={{ marginTop: '1rem' }}>
        <button className="btn" disabled={step === 1} onClick={() => go(step - 1)}>← Back</button>
        <button className="btn btn-gold" disabled={step === 7} onClick={() => go(step + 1)}>Next →</button>
        <Link className="btn right" to={`/customers/${f.tin}`}>Customer history</Link></div>
    </>
  );
}

const editable = (f) => { const { createdAt, updatedAt, completedAt, filedAt, status, docCounts, filingReference, taxCalc, ruleVerified, taxPayableCents, balanceCents, refundCents, employerNames, ...r } = f; return r; };

function NotesBox({ id, notes, reload }) {
  const { toast } = useUI(); const [t, setT] = useState('');
  return <div className="glass"><h2>Staff Remarks</h2>
    <textarea rows={3} value={t} onChange={(e) => setT(e.target.value)} placeholder="Add a note (history is preserved, notes cannot be edited)" />
    <button className="btn" style={{ marginTop: 8 }} disabled={!t.trim()} onClick={async () => { try { await addNote(id, t); setT(''); await reload(); } catch (e) { toast(e.message, 'error'); } }}>Add note</button>
    {notes.map((n) => <div key={n.id} className="calc-row"><span>{n.text}</span><small>{ts(n.createdAt)}</small></div>)}</div>;
}

const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
function DocsStep({ id, f, docs, settings, locked, reload }) {
  const { toast, confirm } = useUI(); const [cat, setCat] = useState(DOC_CATEGORIES[0]); const [emp, setEmp] = useState(0); const [busy, setBusy] = useState(false); const [view, setView] = useState(null);
  const [progress, setProgress] = useState(0);
  const onFile = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (!OK_TYPES.includes(file.type)) return toast('Only PDF, JPG and PNG files are allowed.', 'error');
    if (file.size > settings.maxFileMB * 1024 * 1024) return toast(`File exceeds ${settings.maxFileMB} MB limit.`, 'error');
    setBusy(true); setProgress(0); try { await uploadDoc(id, file, cat, emp, setProgress); toast('Uploaded.', 'success'); await reload(); } catch (er) { toast(`Upload failed: ${er.message}`, 'error'); } finally { setBusy(false); setProgress(0); }
  };
  const open = async (d, download) => { try { const url = await docUrl(d.path); if (download) window.open(url, '_blank'); else setView({ url, type: d.type, name: d.name }); } catch (er) { toast(er.message, 'error'); } };
  const hasT10 = (f.docCounts?.['T10 Certificate'] || 0) > 0;
  return <div className="glass"><h2>Documents</h2>
    {settings.t10Required !== false && !hasT10 && <div className="notice bad">T10 certificate is missing – filing cannot be completed.</div>}
    {!locked && <div className="row"><select style={{ width: 'auto' }} value={cat} onChange={(e) => setCat(e.target.value)}>{DOC_CATEGORIES.map((k) => <option key={k}>{k}</option>)}</select>
      <select style={{ width: 'auto' }} value={emp} onChange={(e) => setEmp(Number(e.target.value))}>{f.employers.map((x, i) => <option key={x.id} value={i}>{x.name || `Employer ${i + 1}`}</option>)}</select>
      <input style={{ width: 'auto' }} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={onFile} disabled={busy} /></div>}
    {busy && <div className="progress" style={{ marginTop: 8 }}><div style={{ width: `${progress}%` }} /></div>}
    <small>PDF, JPG, PNG · max {settings.maxFileMB} MB</small>
    {docs.length === 0 ? <div className="empty">No documents uploaded.</div> : <table><thead><tr><th>File</th><th>Category</th><th>Employer</th><th>Size</th><th /></tr></thead><tbody>
      {docs.map((d) => <tr key={d.id}><td>{d.name}</td><td>{d.category}</td><td>{f.employers[d.employerIdx]?.name || '—'}</td><td>{(d.size / 1024).toFixed(0)} KB</td>
        <td className="row"><button className="btn btn-sm" onClick={() => open(d, false)}>Preview</button><button className="btn btn-sm" onClick={() => open(d, true)}>Download</button>
          {!locked && <button className="btn btn-sm btn-danger" onClick={async () => { if (await confirm(`Delete ${d.name}?`)) { await deleteDocument(id, d); await reload(); } }}>Delete</button>}</td></tr>)}</tbody></table>}
    {view && <div style={{ marginTop: '1rem' }}><div className="row between"><strong>{view.name}</strong><button className="btn btn-sm" onClick={() => setView(null)}>Close</button></div>
      {view.type === 'application/pdf' ? <iframe className="preview-frame" src={view.url} title={view.name} /> : <img src={view.url} alt={view.name} style={{ maxWidth: '100%' }} />}</div>}</div>;
}
