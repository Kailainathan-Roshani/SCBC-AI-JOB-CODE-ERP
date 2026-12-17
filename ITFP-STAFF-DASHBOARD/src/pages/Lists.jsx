import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listFilings, getSettings } from '../lib/db.js';
import { fmt } from '../lib/money.js';
import { DOC_CATEGORIES } from '../lib/workflow.js';
import { Loading, Empty, StatusBadge, ts } from '../components/UI.jsx';

function useFilings() { const [r, setR] = useState(null); const [e, setE] = useState(null); const [s, setS] = useState({});
  useEffect(() => { Promise.all([listFilings(), getSettings()]).then(([a, b]) => { setR(a); setS(b); }).catch((x) => setE(x.message)); }, []); return [r, e, s]; }

export function TaxCalculations() {
  const [rows, err] = useFilings();
  if (err) return <div className="notice bad">{err}</div>; if (!rows) return <Loading />;
  return <><h1>Tax Calculations</h1><div className="glass table-wrap">{rows.length === 0 ? <Empty>No filings yet.</Empty> :
    <table><thead><tr><th>Customer</th><th>Year</th><th className="num">Gross</th><th className="num">Taxable</th><th className="num">Tax</th><th className="num">APIT</th><th className="num">Balance / Refund</th><th>Rules</th><th /></tr></thead><tbody>
      {rows.map((f) => <tr key={f.id}><td>{f.fullName}</td><td>{f.assessmentYear}</td><td className="num">{fmt(f.taxCalc?.grossEmployment || 0)}</td><td className="num">{fmt(f.taxCalc?.taxable || 0)}</td>
        <td className="num">{fmt(f.taxPayableCents || 0)}</td><td className="num">{fmt(f.taxCalc?.apit || 0)}</td><td className="num">{f.balanceCents >= 0 ? fmt(f.balanceCents || 0) : `Refund ${fmt(f.refundCents)}`}</td>
        <td>{f.ruleVerified ? <span className="badge ok">verified</span> : <span className="badge warn">unverified</span>}</td><td><Link to={`/filings/${f.id}?step=5`}>Breakdown</Link></td></tr>)}</tbody></table>}</div></>;
}

export function DocumentsOverview() {
  const [rows, err, s] = useFilings();
  if (err) return <div className="notice bad">{err}</div>; if (!rows) return <Loading />;
  return <><h1>Documents</h1><div className="glass table-wrap">{rows.length === 0 ? <Empty>No filings yet.</Empty> :
    <table><thead><tr><th>Customer</th><th>Year</th>{DOC_CATEGORIES.map((c) => <th key={c} className="num">{c}</th>)}<th /></tr></thead><tbody>
      {rows.map((f) => <tr key={f.id}><td>{f.fullName}</td><td>{f.assessmentYear}</td>
        {DOC_CATEGORIES.map((c) => <td key={c} className="num">{c === 'T10 Certificate' && s.t10Required !== false && !(f.docCounts?.[c] > 0) ? <span className="badge bad">missing</span> : (f.docCounts?.[c] || 0)}</td>)}
        <td><Link to={`/filings/${f.id}?step=6`}>Manage</Link></td></tr>)}</tbody></table>}</div></>;
}

export function HistoryIndex() {
  const [rows, err] = useFilings(); const [q, setQ] = useState(''); const [ay, setAy] = useState('');
  const [status, setStatus] = useState('');
  if (err) return <div className="notice bad">{err}</div>; if (!rows) return <Loading />;
  const filtered = rows.filter((f) =>
    (!q || `${f.fullName} ${f.tin} ${f.nic} ${f.filingReference || ''}`.toLowerCase().includes(q.toLowerCase())) &&
    (!ay || f.assessmentYear === ay) && (!status || f.status === status));
  const years = [...new Set(rows.map((f) => f.assessmentYear))].sort();
  const statuses = [...new Set(rows.map((f) => f.status))].sort();
  return <><h1>Filing History</h1>
    <div className="glass row"><input placeholder="Search name, NIC, TIN or filing reference" value={q} onChange={(e) => setQ(e.target.value)} />
      <select style={{ width: 'auto' }} value={ay} onChange={(e) => setAy(e.target.value)}><option value="">All assessment years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
      <select style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
    <div className="glass table-wrap">{filtered.length === 0 ? <Empty>No filing records match.</Empty> :
      <table><thead><tr><th>Reference</th><th>Customer</th><th>TIN</th><th>Year</th><th>Status</th><th>Created</th><th>Updated</th><th>Filed</th><th /></tr></thead><tbody>
        {filtered.map((f) => <tr key={f.id}><td>{f.filingReference || f.id}</td><td><Link to={`/customers/${f.tin}`}>{f.fullName}</Link></td><td>{f.tin}</td><td>{f.assessmentYear}</td><td><StatusBadge s={f.status} /></td>
          <td><small>{ts(f.createdAt)}</small></td><td><small>{ts(f.updatedAt)}</small></td><td><small>{ts(f.filedAt)}</small></td><td><Link to={`/filings/${f.id}`}>View</Link></td></tr>)}
      </tbody></table>}</div></>;
}
