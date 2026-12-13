import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, getDoc, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { FiUpload, FiFileText, FiRotateCcw, FiSend, FiCheckCircle } from 'react-icons/fi';
import { db, storage, isConfigured } from '../firebase';
import {
  ACCEPT, ALLOWED_TYPES, BANKS, BUSINESS_LOAN_TYPES, BUSINESS_TYPES, DOC_FIELDS, GENDERS, LOAN_TYPES,
  MAX_FILE_MB, REPAYMENT_METHODS, lkr, num,
} from '../constants';

// ---- validators (Sri Lanka) ----
// HELPERS-START
const toNationalPhone = (v) => {
  let d = String(v).replace(/[\s\-()]/g, '');
  if (d.startsWith('+94')) d = '0' + d.slice(3);
  else if (/^94\d{9}$/.test(d)) d = '0' + d.slice(2);
  return d;
};
const validPhone = (v) => /^0(7[01245678]\d{7}|(?:11|2[1-7]|3[1-8]|4[17]|5[12457]|6[3-7]|81|9[1-8])\d{7})$/.test(toNationalPhone(v));
const validNic = (v) => {
  const n = String(v).trim().toUpperCase();
  let year, day;
  if (/^\d{9}[VX]$/.test(n)) { year = 1900 + parseInt(n.slice(0, 2), 10); day = parseInt(n.slice(2, 5), 10); }
  else if (/^\d{12}$/.test(n)) { year = parseInt(n.slice(0, 4), 10); day = parseInt(n.slice(4, 7), 10); }
  else return false;
  const dayOk = (day >= 1 && day <= 366) || (day >= 501 && day <= 866);
  return dayOk && year >= 1900 && year <= new Date().getFullYear() - 16;
};
const validName = (v) => /^[\p{L}\p{M}][\p{L}\p{M} .'\-]{2,59}$/u.test(String(v).trim()) && (String(v).match(/\p{L}/gu) || []).length >= 3;
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(String(v).trim());
const ageOf = (iso) => { const d = new Date(iso); const t = new Date(); let a = t.getFullYear() - d.getFullYear(); if (t < new Date(t.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
// HELPERS-END

// Free file storage: Cloudinary (unsigned upload). Falls back to Firebase Storage if not configured.
const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const useCloudinary = Boolean(CLOUD && PRESET);
async function cloudinaryUpload(file, folder) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', PRESET);
  fd.append('folder', folder);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`, { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
    e.code = 'storage/cloudinary';
    throw e;
  }
  return { url: data.secure_url, path: data.public_id };
}

// Default (free, no Blaze/Cloudinary): files are stored inside Firestore in small base64 chunks.
const USE_FB_STORAGE = import.meta.env.VITE_USE_FIREBASE_STORAGE === 'true';
const fsMode = !useCloudinary && !USE_FB_STORAGE;
const CHUNK = 750000;           // base64 chars per Firestore doc (limit is 1 MiB)
const FS_MAX_MB = 3;            // max file size in Firestore mode (after image compression)
const readBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});
async function compressImage(file) {
  if (!file.type.startsWith('image/') || file.size < 300 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.75));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}
async function firestoreUpload(file, proposalId) {
  const f2 = await compressImage(file);
  if (f2.size > FS_MAX_MB * 1024 * 1024) {
    const e = new Error(`${file.name} is larger than ${FS_MAX_MB} MB.`); e.code = 'storage/too-large'; throw e;
  }
  const b64 = await readBase64(f2);
  const fileId = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const n = Math.ceil(b64.length / CHUNK);
  const batch = writeBatch(db);
  for (let i = 0; i < n; i++) {
    batch.set(doc(db, 'lpl_proposals', proposalId, 'files', `${fileId}_${i}`), { fileId, i, data: b64.slice(i * CHUNK, (i + 1) * CHUNK) });
  }
  await batch.commit();
  return { name: f2.name, type: f2.type, size: f2.size, fileId, chunks: n };
}

const today = () => new Date().toISOString().slice(0, 10);
const preparedByDefault = () => {
  try {
    return new URLSearchParams(window.location.search).get('user') || localStorage.getItem('lpl_user') || '';
  } catch { return ''; }
};
const initialForm = () => ({
  fullName: '', nic: '', dob: '', gender: '', contact: '', email: '', address: '',
  bizName: '', bizType: '', bizReg: '', bizAddress: '', bizStart: '', bizEmployees: '',
  loanType: '', amount: '', purpose: '', bank: '', period: '', repayment: '',
  incBusiness: '', incSalary: '', incOther: '',
  expRent: '', expSalary: '', expUtil: '', expOther: '',
  existingRepayment: '',
  preparedBy: preparedByDefault(), remarks: '',
});
const initialFiles = () => Object.fromEntries(DOC_FIELDS.map((d) => [d.key, []]));
const newId = () => doc(collection(db, 'lpl_proposals')).id;

function Field({ label, req, error, hint, full, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''} ${full ? 'full' : ''}`}>
      <label>{label}{req && <span className="req">*</span>}</label>
      {hint && <span className="hint">{hint}</span>}
      {children}
      {error && <p className="err">{error}</p>}
    </div>
  );
}

export const STEPS = [
  ['A', 'Client Information'], ['B', 'Business Information'], ['C', 'Loan Details'], ['D', 'Income'],
  ['E', 'Expenses'], ['F', 'Financial Summary'], ['G', 'Document Upload'], ['H', 'Review & Submit'],
];
const STEP_FIELDS = {
  0: ['fullName', 'nic', 'dob', 'contact', 'email', 'address'],
  1: ['bizName', 'bizType', 'bizAddress', 'bizStart', 'bizEmployees'],
  2: ['loanType', 'amount', 'period', 'purpose'],
  3: ['incBusiness', 'incSalary', 'incOther'],
  4: ['expRent', 'expSalary', 'expUtil', 'expOther'],
  5: ['existingRepayment'],
};
const ALL_KEYS = Object.values(STEP_FIELDS).flat();
const idNo = (prefix, n, year) => `${prefix}${year ? `-${year}` : ''}-${String(n).padStart(5, '0')}`;

function Sec({ n, title, cur, children }) {
  if (STEPS[cur][0] !== n) return null;
  return (
    <div className="form-section">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export default function ProposalForm({ notify, step, maxStep, onStep, onReset, onReference, visit }) {
  const [f, setF] = useState(initialForm);
  const [files, setFiles] = useState(initialFiles);
  const [shown, setShown] = useState({});
  const [nextIds, setNextIds] = useState({ proposal: 1, client: 1 });
  const [done, setDone] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState('');
  const lock = useRef(false);                       // blocks double-click / double submit
  const proposalId = useRef(isConfigured ? newId() : 'offline'); // fixed per form instance => idempotent
  const formEl = useRef(null);

  const loadNextIds = async () => {
    if (!isConfigured) return;
    try {
      const c = await getDoc(doc(db, 'lpl_counters', 'proposals'));
      const d = c.exists() ? c.data() : {};
      setNextIds({ proposal: (d.proposal || 0) + 1, client: (d.client || 0) + 1 });
    } catch (e) { console.warn('ID preview unavailable', e); }
  };
  useEffect(() => { loadNextIds(); }, []);
  useEffect(() => { onReference(idNo('LPL', nextIds.proposal, new Date().getFullYear())); }, [nextIds, onReference]);
  useEffect(() => { setDone(null); }, [visit]); // sidebar click closes the success screen

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setClean = (k, fn) => (e) => setF((p) => ({ ...p, [k]: fn(e.target.value) }));
  const onlyDigits = (v) => v.replace(/\D/g, '');
  const isBizLoan = BUSINESS_LOAN_TYPES.includes(f.loanType) || num(f.incBusiness) > 0;

  const calc = useMemo(() => {
    const income = num(f.incBusiness) + num(f.incSalary) + num(f.incOther);
    const expenses = num(f.expRent) + num(f.expSalary) + num(f.expUtil) + num(f.expOther);
    const net = income - expenses;
    return { income, expenses, net, capacity: net - num(f.existingRepayment) };
  }, [f]);

  const pickFiles = (key, multi) => (e) => {
    const list = Array.from(e.target.files || []);
    e.target.value = '';
    if (!list.length) return;
    const bad = list.find((x) => !ALLOWED_TYPES.includes(x.type) || x.size > MAX_FILE_MB * 1024 * 1024);
    const big = fsMode && list.find((x) => x.type === 'application/pdf' && x.size > FS_MAX_MB * 1024 * 1024);
    if (big) return notify('error', `${big.name}: PDF must be under ${FS_MAX_MB} MB.`);
    if (bad) return notify('error', `${bad.name}: only PDF, JPG, JPEG, PNG up to ${MAX_FILE_MB} MB allowed.`);
    setFiles((p) => ({ ...p, [key]: multi ? [...p[key], ...list] : [list[0]] }));
  };
  const removeFile = (key, idx) => setFiles((p) => ({ ...p, [key]: p[key].filter((_, i) => i !== idx) }));

  function validate() {
    const e = {};
    const req = (k, msg) => { if (!String(f[k]).trim()) e[k] = msg || 'Required'; };
    req('fullName'); req('nic'); req('contact'); req('address'); req('loanType'); req('purpose');
    if (f.fullName.trim() && !validName(f.fullName)) e.fullName = 'Enter a valid full name (letters only, min 3)';
    if (f.nic.trim() && !validNic(f.nic)) e.nic = 'Invalid NIC. Use 9 digits + V/X (e.g. 912345678V) or 12 digits';
    if (f.contact.trim() && !validPhone(f.contact)) e.contact = 'Invalid Sri Lankan number. Use 07XXXXXXXX, 0XXXXXXXXX or +947XXXXXXXX';
    if (f.email.trim() && !validEmail(f.email)) e.email = 'Enter a valid email (name@example.com)';
    if (!(num(f.amount) > 0)) e.amount = 'Enter the requested amount';
    if (isBizLoan) { req('bizName'); req('bizType'); req('bizAddress'); }
    if (!(num(f.incBusiness) > 0 || num(f.incSalary) > 0)) {
      e.incBusiness = 'Enter business or salary income'; e.incSalary = 'Enter business or salary income';
    }
    ['bizEmployees', 'period', 'incBusiness', 'incSalary', 'incOther', 'expRent', 'expSalary', 'expUtil', 'expOther', 'existingRepayment', 'amount']
      .forEach((k) => { if (!e[k] && f[k] !== '' && num(f[k]) < 0) e[k] = 'Cannot be negative'; });
    if (f.dob) {
      if (f.dob > today()) e.dob = 'Date of birth cannot be in the future';
      else if (ageOf(f.dob) < 18) e.dob = 'Client must be at least 18 years old';
      else if (ageOf(f.dob) > 100) e.dob = 'Enter a valid date of birth';
    }
    if (f.period && (!Number.isInteger(num(f.period)) || num(f.period) < 1 || num(f.period) > 480)) e.period = 'Enter 1 to 480 months';
    if (f.bizEmployees && !Number.isInteger(num(f.bizEmployees))) e.bizEmployees = 'Enter a whole number';
    if (f.bizStart && f.bizStart > today()) e.bizStart = 'Start date cannot be in the future';
    return e;
  }

  const goTo = (i) => {
    onStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const focusFirstError = () => setTimeout(() => {
    const el = formEl.current?.querySelector('.has-error input, .has-error select, .has-error textarea');
    if (!el) return;
    el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    el.focus({ preventScroll: true });
  }, 120);
  const stepErrors = (i, all) => Object.fromEntries(Object.entries(all).filter(([k]) => (STEP_FIELDS[i] || []).includes(k)));
  function next() {
    const errs = stepErrors(step, validate());
    setShown((p) => ({ ...p, ...Object.fromEntries((STEP_FIELDS[step] || []).map((k) => [k, true])) }));
    const n = Object.keys(errs).length;
    if (n) { notify('error', `Please fix ${n} highlighted field${n > 1 ? 's' : ''} to continue.`); return focusFirstError(); }
    goTo(step + 1);
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    if (step < STEPS.length - 1) return next();
    // only the real "Submit Proposal" button may submit (guards against stray form submits)
    if (ev.nativeEvent?.submitter?.dataset?.submit !== '1') return;
    if (lock.current) return;
    const errs = validate();
    setShown(Object.fromEntries(ALL_KEYS.map((k) => [k, true])));
    if (Object.keys(errs).length) {
      const bad = Object.keys(STEP_FIELDS).map(Number).find((i) => Object.keys(stepErrors(i, errs)).length);
      notify('error', 'Please fix the highlighted fields.');
      if (bad !== undefined) goTo(bad);
      focusFirstError();
      return;
    }
    if (!isConfigured) return notify('error', 'Firebase is not configured. Add your keys to .env first.');

    lock.current = true; setSubmitting(true);
    try {
      const id = proposalId.current;

      // 1) upload documents -> Firebase Storage  lpl_documents/{proposalId}/
      let documents = {};
      try {
        for (const d of DOC_FIELDS) {
          documents[d.key] = [];
          for (const file of files[d.key]) {
            setProgress(`Uploading ${file.name}…`);
            if (fsMode) {
              const m = await firestoreUpload(file, id);
              documents[d.key].push({ ...m, uploaded: true, provider: 'firestore' });
            } else if (useCloudinary) {
              const r = await cloudinaryUpload(file, `lpl_documents/${id}`);
              documents[d.key].push({ name: file.name, type: file.type, size: file.size, path: r.path, url: r.url, uploaded: true, provider: 'cloudinary' });
            } else {
              const path = `lpl_documents/${id}/${d.key}_${Date.now()}_${file.name.replace(/[^\w.\-]/g, '_')}`;
              const r = ref(storage, path);
              await uploadBytes(r, file, { contentType: file.type });
              documents[d.key].push({ name: file.name, type: file.type, size: file.size, path, url: await getDownloadURL(r), uploaded: true, provider: 'firebase' });
            }
          }
        }
      } catch (upErr) {
        if (!String(upErr.code || '').startsWith('storage/')) throw upErr;
        console.error('LPL storage error:', upErr);
        const go = window.confirm(
          `Documents could not be uploaded (${upErr.code}).\n${upErr.message || 'File storage is not ready.'}\n\nSubmit the proposal WITHOUT the document files?\n(File names will be saved; upload them again after storage is fixed.)`
        );
        if (!go) { notify('error', 'Submission cancelled. Fix Firebase Storage, then submit again.'); return; }
        documents = Object.fromEntries(DOC_FIELDS.map((d) => [d.key, files[d.key].map((x) => ({ name: x.name, type: x.type, size: x.size, uploaded: false }))]));
      }

      // 2) save to Firestore with unique auto-generated numbers
      setProgress('Saving proposal…');
      const pRef = doc(db, 'lpl_proposals', id);
      let created = null;
      await runTransaction(db, async (tx) => {
        if ((await tx.get(pRef)).exists()) throw new Error('DUPLICATE');
        const cRef = doc(db, 'lpl_counters', 'proposals');
        const cs = await tx.get(cRef);
        const c = cs.exists() ? cs.data() : {};
        const pn = (c.proposal || 0) + 1, cn = (c.client || 0) + 1;
        tx.set(cRef, { proposal: pn, client: cn }, { merge: true });
        created = { proposalNumber: idNo('LPL', pn, new Date().getFullYear()), clientId: idNo('CLT', cn), clientName: f.fullName.trim(), amount: num(f.amount) };
        tx.set(pRef, {
          proposalNumber: idNo('LPL', pn, new Date().getFullYear()),
          clientId: idNo('CLT', cn),
          clientName: f.fullName.trim(),
          loanType: f.loanType,
          requestedAmount: num(f.amount),
          status: 'Pending',
          createdAt: serverTimestamp(),
          client: { fullName: f.fullName.trim(), nic: f.nic.trim(), dob: f.dob, gender: f.gender, contact: f.contact.trim(), email: f.email.trim(), address: f.address.trim() },
          business: { name: f.bizName.trim(), type: f.bizType, registrationNumber: f.bizReg.trim(), address: f.bizAddress.trim(), startDate: f.bizStart, employees: f.bizEmployees ? num(f.bizEmployees) : null },
          loan: { type: f.loanType, amount: num(f.amount), purpose: f.purpose.trim(), preferredBank: f.bank, periodMonths: f.period ? num(f.period) : null, repaymentMethod: f.repayment },
          income: { business: num(f.incBusiness), salary: num(f.incSalary), other: num(f.incOther), total: calc.income },
          expenses: { rent: num(f.expRent), salary: num(f.expSalary), utilities: num(f.expUtil), other: num(f.expOther), total: calc.expenses },
          summary: { totalIncome: calc.income, totalExpenses: calc.expenses, netProfit: calc.net, existingRepayment: num(f.existingRepayment), repaymentCapacity: calc.capacity },
          documents,
          proposalInfo: { preparedBy: f.preparedBy.trim(), preparedDate: today(), remarks: f.remarks.trim() },
        });
      });

      notify('success', 'Proposal Submitted Successfully!');
      setF(initialForm()); setFiles(initialFiles()); setShown({});
      loadNextIds();
      proposalId.current = newId();
      onReset();
      setDone(created);
      setTimeout(() => formEl.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 30);
    } catch (err) {
      console.error('LPL submit error:', err);
      const code = err.code || '';
      const hints = {
        'permission-denied': 'Firestore rules block this write. Publish firestore.rules in Firebase Console → Firestore → Rules.',
        'storage/unauthorized': 'Storage rules block the upload. Publish storage.rules in Firebase Console → Storage → Rules.',
        'storage/bucket-not-found': 'Storage is not enabled, or VITE_FIREBASE_STORAGE_BUCKET in .env is wrong.',
        'storage/unknown': 'Storage upload failed. Check Storage is enabled (Blaze plan) and the bucket name in .env.',
        'storage/retry-limit-exceeded': 'Storage upload timed out. Check Storage is enabled and your internet.',
        'unavailable': 'Cannot reach Firebase. Check your internet connection.',
        'failed-precondition': 'Firestore database is not created yet (Firebase Console → Firestore → Create database).',
        'not-found': 'Firestore database was not found. Create it in Firebase Console first.',
      };
      notify('error', err.message === 'DUPLICATE'
        ? 'This proposal was already submitted.'
        : `Submission failed${code ? ` (${code})` : ''}. ${hints[code] || err.message || 'Please try again.'}`);
    } finally {
      lock.current = false; setSubmitting(false); setProgress('');
    }
  }

  const reset = () => { setF(initialForm()); setFiles(initialFiles()); setShown({}); onReset(); };
  if (done) {
    return (
      <div ref={formEl} className="glass form-shell" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
        <div className="empty-icon" style={{ background: 'rgba(16,185,129,.12)', color: 'var(--emerald)' }}><FiCheckCircle /></div>
        <h2>Proposal Submitted Successfully!</h2>
        <p style={{ margin: '.2rem 0' }}>Proposal Number</p>
        <div className="price">{done.proposalNumber}</div>
        <p>
          {done.clientName} · {done.clientId} · {lkr(done.amount)}<br />
          Status: <span className="badge warn">Pending</span>
        </p>
        <p>You can see it in the Submitted Proposals list below.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: '1rem' }}>
          <button type="button" className="btn btn-gold" onClick={() => setDone(null)}>+ Submit Another Proposal</button>
        </div>
      </div>
    );
  }

  const live = validate();
  const E = Object.fromEntries(Object.entries(live).filter(([k]) => shown[k]));

  return (
    <>
      <nav className="step-pills" aria-label="Proposal steps">
        {STEPS.map(([k, name], i) => (
          <button key={k} type="button" disabled={i > maxStep} aria-current={i === step ? 'step' : undefined}
            className={`step-chip ${i === step ? 'active' : i < maxStep ? 'done' : ''}`}
            onClick={() => goTo(i)}>
            {i + 1}. {name}
          </button>
        ))}
      </nav>

      <form ref={formEl} className="glass form-shell" onSubmit={onSubmit} noValidate
        onBlur={(e) => { const n = e.target.name; if (n) setShown((p) => (p[n] ? p : { ...p, [n]: true })); }}>

      <Sec cur={step} n="A" title="Client Information">
        <div className="form-grid">
          <Field label="Client ID" hint="Auto generated"><input type="text" value={idNo('CLT', nextIds.client)} readOnly /></Field>
          <Field label="Full Name" req error={E.fullName}><input type="text" maxLength={60} value={f.fullName} name="fullName" onChange={setClean('fullName', (v) => v.replace(/[^\p{L}\p{M} .'\-]/gu, ''))} /></Field>
          <Field label="NIC Number" req error={E.nic} hint="e.g. 912345678V or 199112345678"><input type="text" maxLength={12} value={f.nic} name="nic" onChange={setClean('nic', (v) => v.toUpperCase().replace(/[^0-9VX]/g, ''))} /></Field>
          <Field label="Date of Birth"><input type="date" value={f.dob} name="dob" onChange={set('dob')} max={today()} /></Field>
          <Field label="Gender">
            <select value={f.gender} name="gender" onChange={set('gender')}><option value="">Select</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select>
          </Field>
          <Field label="Contact Number" req error={E.contact} hint="e.g. 0771234567 or +94771234567"><input type="tel" inputMode="tel" maxLength={13} value={f.contact} name="contact" onChange={setClean('contact', (v) => v.replace(/[^\d+\s-]/g, ''))} /></Field>
          <Field label="Email Address" error={E.email}><input type="email" value={f.email} name="email" onChange={set('email')} /></Field>
          <Field label="Residential Address" req error={E.address} full><textarea rows={2} value={f.address} name="address" onChange={set('address')} /></Field>
        </div>
      </Sec>

      <Sec cur={step} n="B" title="Business Information">
        <div className="form-grid">
          <Field label="Business Name" req={isBizLoan} error={E.bizName} hint={isBizLoan ? '' : 'Required for business / SME loans'}><input type="text" value={f.bizName} name="bizName" onChange={set('bizName')} /></Field>
          <Field label="Business Type" req={isBizLoan} error={E.bizType}>
            <select value={f.bizType} name="bizType" onChange={set('bizType')}><option value="">Select</option>{BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Registration Number"><input type="text" value={f.bizReg} name="bizReg" onChange={set('bizReg')} /></Field>
          <Field label="Business Start Date"><input type="date" value={f.bizStart} name="bizStart" onChange={set('bizStart')} max={today()} /></Field>
          <Field label="Number of Employees"><input type="number" min="0" value={f.bizEmployees} name="bizEmployees" onChange={set('bizEmployees')} /></Field>
          <Field label="Business Address" req={isBizLoan} error={E.bizAddress}><textarea rows={2} value={f.bizAddress} name="bizAddress" onChange={set('bizAddress')} /></Field>
        </div>
      </Sec>

      <Sec cur={step} n="C" title="Loan Details">
        <div className="form-grid">
          <Field label="Proposal Number" hint="Auto generated"><input type="text" value={idNo('LPL', nextIds.proposal, new Date().getFullYear())} readOnly /></Field>
          <Field label="Loan Type" req error={E.loanType}>
            <select value={f.loanType} name="loanType" onChange={set('loanType')}><option value="">Select</option>{LOAN_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Requested Loan Amount (LKR)" req error={E.amount}><input type="number" min="0" value={f.amount} name="amount" onChange={set('amount')} /></Field>
          <Field label="Loan Period (Months)"><input type="number" min="1" value={f.period} name="period" onChange={set('period')} /></Field>
          <Field label="Preferred Bank">
            <select value={f.bank} name="bank" onChange={set('bank')}><option value="">Select</option>{BANKS.map((b) => <option key={b}>{b}</option>)}</select>
          </Field>
          <Field label="Repayment Method">
            <select value={f.repayment} name="repayment" onChange={set('repayment')}><option value="">Select</option>{REPAYMENT_METHODS.map((r) => <option key={r}>{r}</option>)}</select>
          </Field>
          <Field label="Loan Purpose" req error={E.purpose} full><textarea rows={2} value={f.purpose} name="purpose" onChange={set('purpose')} /></Field>
        </div>
      </Sec>

      <Sec cur={step} n="D" title="Income Details">
        <div className="form-grid">
          <Field label="Monthly Business Income (LKR)" error={E.incBusiness} hint="Business or salary income required"><input type="number" min="0" value={f.incBusiness} name="incBusiness" onChange={set('incBusiness')} /></Field>
          <Field label="Monthly Salary Income (LKR)" error={E.incSalary} hint="Business or salary income required"><input type="number" min="0" value={f.incSalary} name="incSalary" onChange={set('incSalary')} /></Field>
          <Field label="Other Monthly Income (LKR)"><input type="number" min="0" value={f.incOther} name="incOther" onChange={set('incOther')} /></Field>
          <Field label="Total Monthly Income (LKR)"><input type="text" value={lkr(calc.income)} readOnly /></Field>
        </div>
      </Sec>

      <Sec cur={step} n="E" title="Expense Details">
        <div className="form-grid">
          <Field label="Monthly Rent (LKR)"><input type="number" min="0" value={f.expRent} name="expRent" onChange={set('expRent')} /></Field>
          <Field label="Salary Expenses (LKR)"><input type="number" min="0" value={f.expSalary} name="expSalary" onChange={set('expSalary')} /></Field>
          <Field label="Electricity & Water Expenses (LKR)"><input type="number" min="0" value={f.expUtil} name="expUtil" onChange={set('expUtil')} /></Field>
          <Field label="Other Monthly Expenses (LKR)"><input type="number" min="0" value={f.expOther} name="expOther" onChange={set('expOther')} /></Field>
          <Field label="Total Monthly Expenses (LKR)"><input type="text" value={lkr(calc.expenses)} readOnly /></Field>
        </div>
      </Sec>

      <Sec cur={step} n="F" title="Financial Summary">
        <div className="form-grid">
          <Field label="Existing Monthly Loan Repayment (LKR)"><input type="number" min="0" value={f.existingRepayment} name="existingRepayment" onChange={set('existingRepayment')} /></Field>
        </div>
        <div className="funding-summary">
          <div><small>Total Monthly Income</small><strong>{lkr(calc.income)}</strong></div>
          <div><small>Total Monthly Expenses</small><strong>{lkr(calc.expenses)}</strong></div>
          <div><small>Net Monthly Profit</small><strong className={calc.net < 0 ? 'text-warn' : 'text-good'}>{lkr(calc.net)}</strong></div>
        </div>
        <div className="calc-strip">
          <span>Available Repayment Capacity</span>
          <strong className={calc.capacity < 0 ? 'text-warn' : 'text-good'}>{lkr(calc.capacity)}</strong>
        </div>
      </Sec>

      <Sec cur={step} n="G" title="Document Upload">
        <p style={{ fontSize: '.78rem' }}>Accepted formats: PDF, JPG, JPEG, PNG (max {MAX_FILE_MB} MB each)</p>
        <div className="document-grid">
          {DOC_FIELDS.map((d) => (
            <div key={d.key} className="upload-card">
              <div className="upload-icon"><FiFileText /></div>
              <div>
                <strong>{d.label}</strong>
                {files[d.key].length === 0 && <small className="muted">{d.multi ? 'Multiple files' : 'Single file'}</small>}
                {files[d.key].map((file, i) => (
                  <small key={i} className="names">
                    {file.name} <button type="button" className="link-btn" onClick={() => removeFile(d.key, i)} aria-label={`Remove ${file.name}`}>✕</button>
                  </small>
                ))}
              </div>
              <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                <FiUpload /> {d.multi ? 'Add' : files[d.key].length ? 'Replace' : 'Choose'}
                <input type="file" hidden accept={ACCEPT} multiple={d.multi} onChange={pickFiles(d.key, d.multi)} />
              </label>
            </div>
          ))}
        </div>
      </Sec>

      <Sec cur={step} n="H" title="Review & Submit">
        <div className="form-grid">
          <Field label="Prepared By"><input type="text" value={f.preparedBy} name="preparedBy" onChange={set('preparedBy')} /></Field>
          <Field label="Prepared Date"><input type="text" value={today()} readOnly /></Field>
          <Field label="Employee Remarks" full><textarea rows={3} value={f.remarks} name="remarks" onChange={set('remarks')} /></Field>
          <Field label="Proposal Status"><input type="text" value="Pending (system managed)" readOnly /></Field>
        </div>
      </Sec>

      <div className="form-actions">
        <span className="muted" style={{ fontSize: '.8rem' }}>{progress}</span>
        <div className="row">
          <button type="button" className="btn" onClick={reset} disabled={submitting}><FiRotateCcw /> Reset Form</button>
          {step > 0 && <button type="button" className="btn" onClick={() => goTo(step - 1)} disabled={submitting}>← Back</button>}
          {step < STEPS.length - 1 ? (
            <button key="btn-next" type="button" className="btn btn-gold" onClick={next}>Next →</button>
          ) : (
            <button key="btn-submit" data-submit="1" type="submit" className="btn btn-gold" disabled={submitting}>
              <FiSend /> {submitting ? 'Submitting…' : 'Submit Proposal'}
            </button>
          )}
        </div>
      </div>
    </form>
    </>
  );
}