import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFiling, createFiling, updateFiling, findDuplicateFiling, uploadDocument, listDocuments, deleteDocument, addStaffNote, listStaffNotes, getTaxRules, getSystemSettings } from '../services/firestoreService.js';
import { validateNIC, validateTIN, toNumber, money } from '../utils/validation.js';
import { calculateTax } from '../utils/taxCalculator.js';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';

const STEPS = ['Customer', 'Employment', 'Income', 'Deductions', 'Tax', 'Documents', 'Review'];

export default function ITFPFilingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ fullName: '', nic: '', tin: '', phone: '', email: '', address: '', maritalStatus: 'Single', assessmentYear: ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1], employerName: '', employerTIN: '', designation: '', employmentPeriod: 'Full Year', startDate: '', endDate: '', epfNumber: '', basic: '', transport: '', attendance: '', otherAllow: '', bonus: '', incentives: '', otherIncome: '', employeeEPF: '', employerETF: '', otherDeductions: '', otherAssessable: '', apit: '', credits: '', status: 'Draft', remarks: '' });
  const [errors, setErrors] = useState({});
  const [docs, setDocs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState('');
  const [taxRules, setTaxRules] = useState(null);
  const [locked, setLocked] = useState(false);
  const [filingId, setFilingId] = useState(id || null);

  useEffect(() => {
    (async () => {
      await getSystemSettings();
      if (id) {
        const f = await getFiling(id);
        if (f) { setForm(prev => ({ ...prev, ...f })); setLocked(f.status === 'Completed' || f.status === 'Filed'); setDocs(await listDocuments(id)); setNotes(await listStaffNotes(id)); }
      }
      const rules = await getTaxRules(form.assessmentYear); setTaxRules(rules);
    })();
  }, [id]);

  useEffect(() => { (async () => { const rules = await getTaxRules(form.assessmentYear); setTaxRules(rules); })(); }, [form.assessmentYear]);

  const gross = ['basic', 'transport', 'attendance', 'otherAllow', 'bonus', 'incentives', 'otherIncome'].reduce((s, k) => s + toNumber(form[k]), 0);
  const calc = calculateTax({ totalGross: gross, otherAssessable: toNumber(form.otherAssessable), deductions: toNumber(form.employeeEPF) + toNumber(form.otherDeductions), apit: toNumber(form.apit), credits: toNumber(form.credits) }, taxRules);

  const validateStep = () => {
    const e = {};
    if (step === 0) { if (!form.fullName) e.fullName = 'Required'; const nic = validateNIC(form.nic); if (!nic.valid) e.nic = nic.message; const tin = validateTIN(form.tin); if (!tin.valid) e.tin = tin.message; if (!form.assessmentYear) e.assessmentYear = 'Required'; }
    if (step === 1) { if (!form.employerName) e.employerName = 'Required'; if (form.startDate && form.endDate && form.startDate > form.endDate) e.endDate = 'End before start'; }
    if (step === 3) { if (toNumber(form.employeeEPF) < 0) e.employeeEPF = 'Non-negative'; }
    setErrors(e); return Object.keys(e).length === 0;
  };

  const save = async (statusOverride) => {
    if (locked) return;
    setSaving('Saving...');
    try {
      const payload = { ...form, totalGross: gross, taxPayable: calc.taxPayable, refundAmount: calc.refund, balanceTax: calc.finalBalance, taxableIncome: calc.taxableIncome, totalAssessable: calc.totalAssessable, taxCalculation: calc, status: statusOverride || form.status };
      if (!filingId) {
        const dup = await findDuplicateFiling(form.tin, form.assessmentYear);
        if (dup) { setSaving(''); alert('Duplicate Entry – An ITFP filing already exists for this TIN and Assessment Year.'); navigate(`/filings/${dup.id}`); return; }
        const newId = await createFiling(payload); setFilingId(newId); navigate(`/filings/${newId}`, { replace: true });
      } else { await updateFiling(filingId, payload); }
      setSaving('Saved successfully');
    } catch (err) { setSaving('Save failed'); }
  };

  useEffect(() => { if (locked) return; const t = setTimeout(() => { if (form.fullName && form.tin) save(); }, 1500); return () => clearTimeout(t); }, [form]);

  const handleUpload = async (file, category) => {
    if (!filingId) { alert('Save filing first'); return; }
    if (file.size > 5 * 1024 * 1024) { alert('File too large'); return; }
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) { alert('Invalid type'); return; }
    const d = await uploadDocument(filingId, file, category); setDocs(prev => [...prev, d]);
  };

  const t10Present = docs.some(d => d.category === 'T10');
  const canComplete = t10Present;

  const complete = async () => { if (!canComplete) { alert('T10 document required'); return; } await save('Completed'); setLocked(true); setForm(prev => ({ ...prev, status: 'Completed' })); };
  const markFiled = async () => { await save('Filed'); setForm(prev => ({ ...prev, status: 'Filed' })); };
  const addNote = async () => { if (!filingId || !noteText.trim()) return; await addStaffNote(filingId, noteText.trim()); setNotes(await listStaffNotes(filingId)); setNoteText(''); };

  const next = () => { if (validateStep()) setStep(s => Math.min(STEPS.length - 1, s + 1)); };
  const prev = () => setStep(s => Math.max(0, s - 1));

  return (
    <div>
      <h2>ITFP Filing {filingId ? `(${filingId})` : '(New)'}</h2>
      <div style={{ marginBottom: 8 }}>Status: <b>{form.status}</b> {locked && '(Locked)'}</div>
      <div style={{ marginBottom: 8 }}>{saving}</div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>{STEPS.map((s, i) => <button key={s} onClick={() => setStep(i)} disabled={locked && i > step}>{s}</button>)}</div>

      {step === 0 && (<div>
        <input placeholder="Full Name" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} disabled={locked} />{errors.fullName && <span style={{ color: 'red' }}>{errors.fullName}</span>}<br />
        <input placeholder="NIC" value={form.nic} onChange={e => setForm({ ...form, nic: e.target.value })} disabled={locked} />{errors.nic && <span style={{ color: 'red' }}>{errors.nic}</span>}<br />
        <input placeholder="TIN (9 digits)" value={form.tin} onChange={e => setForm({ ...form, tin: e.target.value })} disabled={locked} />{errors.tin && <span style={{ color: 'red' }}>{errors.tin}</span>}<br />
        <input placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} disabled={locked} /><br />
        <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={locked} /><br />
        <textarea placeholder="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} disabled={locked} /><br />
        <select value={form.maritalStatus} onChange={e => setForm({ ...form, maritalStatus: e.target.value })} disabled={locked}><option>Single</option><option>Married</option><option>Other / Not Specified</option></select><br />
        <select value={form.assessmentYear} onChange={e => setForm({ ...form, assessmentYear: e.target.value })} disabled={locked}>{ASSESSMENT_YEARS.map(y => <option key={y}>{y}</option>)}</select>
      </div>)}

      {step === 1 && (<div>
        <input placeholder="Employer Name" value={form.employerName} onChange={e => setForm({ ...form, employerName: e.target.value })} disabled={locked} />{errors.employerName && <span style={{ color: 'red' }}>{errors.employerName}</span>}<br />
        <input placeholder="Employer TIN" value={form.employerTIN} onChange={e => setForm({ ...form, employerTIN: e.target.value })} disabled={locked} /><br />
        <input placeholder="Designation" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} disabled={locked} /><br />
        <select value={form.employmentPeriod} onChange={e => setForm({ ...form, employmentPeriod: e.target.value })} disabled={locked}><option>Full Year</option><option>Partial Year</option></select><br />
        <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} disabled={locked} /><br />
        <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} disabled={locked} />{errors.endDate && <span style={{ color: 'red' }}>{errors.endDate}</span>}<br />
        <input placeholder="EPF Number" value={form.epfNumber} onChange={e => setForm({ ...form, epfNumber: e.target.value })} disabled={locked} />
      </div>)}

      {step === 2 && (<div>
        {['basic', 'transport', 'attendance', 'otherAllow', 'bonus', 'incentives', 'otherIncome'].map(k => (<div key={k}><input placeholder={k} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} disabled={locked} /></div>))}
        <div>Total Gross: {money(gross)}</div>
      </div>)}

      {step === 3 && (<div>
        <input placeholder="Employee EPF" value={form.employeeEPF} onChange={e => setForm({ ...form, employeeEPF: e.target.value })} disabled={locked} />{errors.employeeEPF && <span style={{ color: 'red' }}>{errors.employeeEPF}</span>}<br />
        <input placeholder="Employer ETF" value={form.employerETF} onChange={e => setForm({ ...form, employerETF: e.target.value })} disabled={locked} /><br />
        <input placeholder="Other Deductions" value={form.otherDeductions} onChange={e => setForm({ ...form, otherDeductions: e.target.value })} disabled={locked} /><br />
        <input placeholder="Other Assessable Income" value={form.otherAssessable} onChange={e => setForm({ ...form, otherAssessable: e.target.value })} disabled={locked} />
      </div>)}

      {step === 4 && (<div>
        <div>APIT Deducted: <input value={form.apit} onChange={e => setForm({ ...form, apit: e.target.value })} disabled={locked} /></div>
        <div>Tax Credits: <input value={form.credits} onChange={e => setForm({ ...form, credits: e.target.value })} disabled={locked} /></div>
        <div>Total Assessable: {money(calc.totalAssessable)}</div>
        <div>Taxable Income: {money(calc.taxableIncome)}</div>
        <div>Tax Payable: {money(calc.taxPayable)}</div>
        <div>APIT: {money(calc.apit)}</div>
        <div>Final Balance: {money(calc.finalBalance)}</div>
        <div>Refund: {money(calc.refund)}</div>
        {!calc.verified && <div style={{ color: 'orange' }}>Tax rules not verified for this assessment year. Calculation is not final.</div>}
        <div>Breakdown: {calc.breakdown.map((b, i) => <div key={i}>{b.from}-{b.to} @ {b.rate}: {money(b.tax)}</div>)}</div>
      </div>)}

      {step === 5 && (<div>
        <h3>Documents</h3>
        {['T10', 'SalarySlip', 'EPF', 'Other'].map(cat => (<div key={cat}><label>{cat}: </label><input type="file" onChange={e => e.target.files[0] && handleUpload(e.target.files[0], cat)} disabled={locked} /></div>))}
        <ul>{docs.map(d => (<li key={d.id}>{d.category} - {d.name} ({d.size} bytes) <a href={d.url} target="_blank" rel="noreferrer">view</a> {!locked && <button onClick={() => deleteDocument(d.id, d.path).then(() => setDocs(docs.filter(x => x.id !== d.id)))}>delete</button>}</li>))}</ul>
        {!t10Present && <div style={{ color: 'orange' }}>T10 document required to complete filing.</div>}
      </div>)}

      {step === 6 && (<div>
        <h3>Review</h3>
        <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify({ ...form, totalGross: gross, taxPayable: calc.taxPayable, refund: calc.refund }, null, 2)}</pre>
        <textarea placeholder="Remarks" value={noteText} onChange={e => setNoteText(e.target.value)} />
        <button onClick={addNote}>Add Note</button>
        <ul>{notes.map(n => <li key={n.id}>{n.note}</li>)}</ul>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {!locked && <button onClick={complete} disabled={!canComplete}>Complete</button>}
          {form.status === 'Completed' && <button onClick={markFiled}>Mark Filed</button>}
          <button onClick={() => save()}>Save</button>
        </div>
      </div>)}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button onClick={prev} disabled={step === 0}>Prev</button>
        <button onClick={next} disabled={step === STEPS.length - 1 || locked}>Next</button>
      </div>
    </div>
  );
}