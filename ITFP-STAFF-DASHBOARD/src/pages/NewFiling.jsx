import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createFiling, getSettings, getCustomer, DEFAULT_SETTINGS } from '../lib/db.js';
import { ASSESSMENT_YEARS } from '../lib/workflow.js';
import { normalizeNic, validNic, validTin, validEmail, validPhone, sanitize } from '../lib/validators.js';
import { Field, useUI } from '../components/UI.jsx';

export default function NewFiling() {
  const nav = useNavigate(); const { toast } = useUI();
  const [s, setS] = useState(DEFAULT_SETTINGS); const [dup, setDup] = useState(null); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ fullName: '', nic: '', tin: '', phone: '', email: '', address: '', marital: 'Other / Not Specified', assessmentYear: ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 2] });
  const [touched, setTouched] = useState(false);
  useEffect(() => { getSettings().then(setS).catch(() => {}); }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setDup(null); };
  const retrieveCustomer = async () => {
    const tin = f.tin.trim();
    if (!tin) return;
    try {
      const customer = await getCustomer(tin);
      if (customer) setF((current) => ({ ...current,
        fullName: customer.fullName || current.fullName, nic: customer.nic || current.nic,
        phone: customer.phone || current.phone, email: customer.email || current.email,
        address: customer.address || current.address, marital: customer.marital || current.marital,
      }));
    } catch (e) { toast(`Could not retrieve customer: ${e.message}`, 'error'); }
  };
  const errs = {
    fullName: !sanitize(f.fullName) && 'Full name is required.',
    nic: !validNic(f.nic) && 'NIC must be 9 digits followed by V/X, or 12 digits.',
    tin: !validTin(f.tin, s.tinPattern) && 'Invalid TIN format (default: 9 digits).',
    email: !validEmail(f.email) && 'Invalid email address.',
    phone: !validPhone(f.phone) && 'Invalid phone number.',
  };
  const submit = async (e) => {
    e.preventDefault(); setTouched(true);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    try { const id = await createFiling({ ...f, nic: normalizeNic(f.nic), tin: f.tin.trim() }); toast('Filing created.', 'success'); nav(`/filings/${id}`); }
    catch (er) { if (er.code === 'duplicate') setDup(er.id); else toast(`Could not create filing: ${er.message}`, 'error'); }
    finally { setBusy(false); }
  };
  const E = (k) => (touched ? errs[k] || null : null);
  return (
    <>
      <h1>New ITFP Filing</h1>
      <p>One filing per customer per assessment year. Existing years are never overwritten.</p>
      {dup && <div className="notice bad"><strong>Duplicate Entry</strong> – An ITFP filing already exists for this TIN and Assessment Year. <Link to={`/filings/${dup}`}>Open the existing filing</Link></div>}
      <form className="glass" onSubmit={submit} noValidate>
        <div className="grid g2">
          <Field label="Full Name *" error={E('fullName')}><input value={f.fullName} onChange={set('fullName')} placeholder="As per NIC" /></Field>
          <Field label="NIC Number *" error={E('nic')}><input value={f.nic} onChange={set('nic')} placeholder="851234567V or 198512345678" /></Field>
          <Field label="TIN Number *" error={E('tin')}><input value={f.tin} onChange={set('tin')} onBlur={retrieveCustomer} placeholder="9-digit TIN" /></Field>
          <Field label="Assessment Year *"><select value={f.assessmentYear} onChange={set('assessmentYear')}>{ASSESSMENT_YEARS.map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Field label="Phone Number" error={E('phone')}><input value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Email Address" error={E('email')}><input value={f.email} onChange={set('email')} /></Field>
          <Field label="Marital Status"><select value={f.marital} onChange={set('marital')}><option>Single</option><option>Married</option><option>Other / Not Specified</option></select></Field>
          <Field label="Permanent Address"><input value={f.address} onChange={set('address')} /></Field>
        </div>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'Creating…' : 'Create Filing'}</button>
      </form>
    </>
  );
}
