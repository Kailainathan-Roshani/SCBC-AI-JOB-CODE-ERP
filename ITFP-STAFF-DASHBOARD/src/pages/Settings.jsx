import React, { useEffect, useState } from 'react';
import { getSettings, saveSettings, listRules, saveRule, DEFAULT_SETTINGS } from '../lib/db.js';
import { Field, Loading, useUI } from '../components/UI.jsx';

const strip = ({ id, ...r }) => r;
export default function SettingsPage() {
  const { toast, confirm } = useUI(); const [s, setS] = useState(null); const [rules, setRules] = useState(null); const [sel, setSel] = useState(''); const [json, setJson] = useState('');
  const load = () => Promise.all([getSettings(), listRules()]).then(([a, b]) => { setS(a); setRules(b); if (!sel && b[0]) { setSel(b[0].id); setJson(JSON.stringify(strip(b[0]), null, 2)); } }).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); }, []);
  if (!s || !rules) return <Loading />;
  const pick = (id) => { setSel(id); setJson(JSON.stringify(strip(rules.find((r) => r.id === id)), null, 2)); };
  const persist = async () => {
    try { new RegExp(s.tinPattern); } catch { return toast('TIN pattern is not a valid regular expression.', 'error'); }
    const maxFileMB = Number(s.maxFileMB);
    if (!Number.isInteger(maxFileMB) || maxFileMB < 1) return toast('Maximum upload size must be a whole number of at least 1 MB.', 'error');
    if ((s.deadlines || []).some((d) => !d.label.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(d.date))) return toast('Every deadline needs a label and valid date.', 'error');
    try { await saveSettings({ ...DEFAULT_SETTINGS, ...s, maxFileMB }); toast('Settings saved.', 'success'); } catch (e) { toast(e.message, 'error'); } };
  const saveR = async (verify) => {
    let r; try { r = JSON.parse(json); } catch { return toast('Rule JSON is invalid.', 'error'); }
    if (!r.assessmentYear || !Array.isArray(r.slabs) || !Number.isInteger(r.personalReliefCents)) return toast('Rule needs assessmentYear, slabs[] and integer personalReliefCents.', 'error');
    if (verify) { if (!r.sourceUrl) return toast('Add an official sourceUrl before verifying.', 'error'); if (!(await confirm('Confirm you have checked these figures against the official IRD source for this assessment year.'))) return;
      r.verified = true; r.lastVerified = new Date().toISOString().slice(0, 10); } else { r.verified = false; r.lastVerified = null; }
    await saveRule(sel, r); toast(verify ? 'Rule marked verified.' : 'Rule saved (unverified).', 'success'); load(); setJson(JSON.stringify(r, null, 2)); };
  const cur = rules.find((r) => r.id === sel);
  return <><h1>Settings</h1>
    <div className="glass"><h2>General</h2><div className="grid g3">
      <Field label="TIN validation pattern (regex)"><input value={s.tinPattern} onChange={(e) => setS({ ...s, tinPattern: e.target.value })} /></Field>
      <Field label="Max upload size (MB)"><input type="number" min="1" value={s.maxFileMB} onChange={(e) => setS({ ...s, maxFileMB: e.target.value })} /></Field>
      <Field label="T10 required before completion"><select value={String(s.t10Required !== false)} onChange={(e) => setS({ ...s, t10Required: e.target.value === 'true' })}><option value="true">Yes</option><option value="false">No</option></select></Field></div>
      <h3>Verified filing deadlines (shown on dashboard)</h3>
      {(s.deadlines || []).map((d, i) => <div className="row" key={i}><input style={{ flex: 2 }} placeholder="Label" value={d.label} onChange={(e) => { const x = [...s.deadlines]; x[i] = { ...d, label: e.target.value }; setS({ ...s, deadlines: x }); }} />
        <input style={{ flex: 1 }} type="date" value={d.date} onChange={(e) => { const x = [...s.deadlines]; x[i] = { ...d, date: e.target.value }; setS({ ...s, deadlines: x }); }} />
        <button className="btn btn-sm btn-danger" onClick={() => setS({ ...s, deadlines: s.deadlines.filter((_, k) => k !== i) })}>×</button></div>)}
      <div className="row" style={{ marginTop: 8 }}><button className="btn" onClick={() => setS({ ...s, deadlines: [...(s.deadlines || []), { label: '', date: '' }] })}>+ Add deadline</button><button className="btn btn-gold" onClick={persist}>Save settings</button></div></div>
    <div className="glass"><h2>Tax rules by assessment year</h2>
      <div className="row"><select style={{ width: 'auto' }} value={sel} onChange={(e) => pick(e.target.value)}>{rules.map((r) => <option key={r.id} value={r.id}>{r.assessmentYear}</option>)}</select>
        {cur && (cur.verified ? <span className="badge ok">verified {cur.lastVerified}</span> : <span className="badge warn">NOT verified</span>)}</div>
      <p>Amounts are in cents (LKR × 100). Editing a rule resets it to unverified. Slab width null = remaining balance. Add qualifying deductions only from official IRD guidance, e.g. <code>{'{"key":"id","label":"Name","maxCents":1000000}'}</code>.</p>
      <textarea rows={22} style={{ fontFamily: 'monospace', fontSize: '.8rem' }} value={json} onChange={(e) => setJson(e.target.value)} />
      <div className="row" style={{ marginTop: 8 }}><button className="btn" onClick={() => saveR(false)}>Save (unverified)</button><button className="btn btn-green" onClick={() => saveR(true)}>Save &amp; mark verified</button>
        <button className="btn" onClick={() => { const y = window.prompt('New assessment year, e.g. 2026/2027'); if (y && /^\d{4}\/\d{4}$/.test(y)) { const id = y.replace('/', '-'); const t = { assessmentYear: y, effectiveFrom: '', personalReliefCents: 0, slabs: [{ widthCents: null, rateBps: 0 }], deductionCategories: [], taxCredits: [], conditions: '', sourceUrl: '', secondarySources: [], verified: false, lastVerified: null }; saveRule(id, t).then(() => { setSel(id); setJson(JSON.stringify(t, null, 2)); load(); }); } }}>+ New year</button></div></div></>;
}
