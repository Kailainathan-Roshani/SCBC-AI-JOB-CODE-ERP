import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listCustomers, listFilings, saveCustomer, getSettings, DEFAULT_SETTINGS } from '../lib/db.js';
import { normalizeNic, validNic, validTin, validEmail, validPhone, sanitize } from '../lib/validators.js';
import { Field, Loading, Empty, useUI, ts } from '../components/UI.jsx';

const EMPTY = { fullName: '', nic: '', tin: '', phone: '', email: '', address: '', marital: 'Other / Not Specified' };
export default function Customers() {
  const nav = useNavigate(); const { toast } = useUI();
  const [rows, setRows] = useState(null); const [filings, setFilings] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS); const [err, setErr] = useState(null);
  const [q, setQ] = useState(''); const [marital, setMarital] = useState('');
  const [form, setForm] = useState(null); const [busy, setBusy] = useState(false);
  const load = () => Promise.all([listCustomers(), listFilings(), getSettings()])
    .then(([customers, f, s]) => { setRows(customers); setFilings(f); setSettings(s); })
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const view = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows || []).filter((c) =>
      (!s || [c.fullName, c.nic, c.tin, c.phone, c.email].some((v) => String(v || '').toLowerCase().includes(s))) &&
      (!marital || c.marital === marital));
  }, [rows, q, marital]);
  if (err) return <div className="notice bad">{err}</div>;
  if (!rows) return <Loading />;
  const open = (c = null) => setForm(c ? { ...EMPTY, ...c, _mode: 'edit' } : { ...EMPTY, _mode: 'create' });
  const save = async (e) => {
    e.preventDefault();
    const c = { ...form, fullName: sanitize(form.fullName), nic: normalizeNic(form.nic), tin: form.tin.trim() };
    if (!c.fullName || !validNic(c.nic) || !validTin(c.tin, settings.tinPattern) ||
      !validEmail(c.email) || !validPhone(c.phone)) {
      toast('Fix the required customer fields and formats.', 'error'); return;
    }
    setBusy(true);
    try { await saveCustomer(c, form._mode); toast('Customer saved.', 'success'); setForm(null); await load(); }
    catch (er) { toast(er.code === 'duplicate' ? er.message : `Could not save customer: ${er.message}`, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <>
      <div className="row between"><h1>Customers</h1><div className="row"><button className="btn" onClick={() => open()}>Add Customer</button><Link className="btn btn-gold" to="/new">New ITFP Filing</Link></div></div>
      {form && <form className="glass" onSubmit={save} noValidate><h2>{form._mode === 'edit' ? 'Edit Customer' : 'Add Customer'}</h2>
        <div className="grid g3">
          <Field label="Full Name *"><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          <Field label="NIC *" error={validNic(form.nic) ? null : 'Invalid NIC'}><input value={form.nic} onChange={(e) => setForm({ ...form, nic: e.target.value })} /></Field>
          <Field label="TIN *" error={validTin(form.tin, settings.tinPattern) ? null : 'Invalid TIN'}><input value={form.tin} disabled={form._mode === 'edit'} onChange={(e) => setForm({ ...form, tin: e.target.value })} /></Field>
          <Field label="Phone" error={validPhone(form.phone) ? null : 'Invalid phone number'}><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email" error={validEmail(form.email) ? null : 'Invalid email'}><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Marital Status"><select value={form.marital} onChange={(e) => setForm({ ...form, marital: e.target.value })}><option>Single</option><option>Married</option><option>Other / Not Specified</option></select></Field>
          <Field label="Address"><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        </div><div className="row"><button className="btn btn-gold" disabled={busy}>{busy ? 'Saving…' : 'Save Customer'}</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div></form>}
      <div className="glass"><div className="row"><input placeholder="Search name, NIC, TIN, phone or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select style={{ width: 'auto' }} value={marital} onChange={(e) => setMarital(e.target.value)}><option value="">All marital statuses</option><option>Single</option><option>Married</option><option>Other / Not Specified</option></select></div></div>
      <div className="glass table-wrap">{view.length === 0 ? <Empty>No customers match.</Empty> :
        <table><thead><tr><th>Full Name</th><th>NIC</th><th>TIN</th><th>Phone</th><th>Email</th><th>Filings</th><th>Updated</th><th /></tr></thead><tbody>
          {view.map((c) => { const count = filings.filter((f) => f.tin === c.tin).length; return <tr key={c.tin}><td>{c.fullName}</td><td>{c.nic}</td><td>{c.tin}</td><td>{c.phone || '—'}</td><td>{c.email || '—'}</td><td>{count}</td><td><small>{ts(c.updatedAt)}</small></td><td className="row"><button className="btn btn-sm" onClick={() => open(c)}>Edit</button><button className="btn btn-sm" onClick={() => nav(`/customers/${c.tin}`)}>View</button></td></tr>; })}
        </tbody></table>}</div>
    </>
  );
}
