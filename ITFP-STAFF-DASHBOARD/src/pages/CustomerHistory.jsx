import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listCustomerFilings } from '../lib/db.js';
import { fmt } from '../lib/money.js';
import { Loading, StatusBadge, Empty, ts } from '../components/UI.jsx';

export default function CustomerHistory() {
  const { tin } = useParams(); const [rows, setRows] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { listCustomerFilings(tin).then(setRows).catch((e) => setErr(e.message)); }, [tin]);
  if (err) return <div className="notice bad">{err}</div>;
  if (!rows) return <Loading />;
  if (!rows.length) return <Empty>No filings for TIN {tin}.</Empty>;
  const f0 = rows[rows.length - 1];
  const money = (f, v) => (f.ruleVerified ? fmt(v || 0) : <span className="badge warn">unverified</span>);
  const delta = (cur, prev) => (prev == null ? '—' : (cur - prev >= 0 ? '+' : '−') + fmt(Math.abs(cur - prev)).replace('LKR ', ''));
  return (
    <>
      <h1>{f0.fullName}</h1>
      <p>NIC {f0.nic} · TIN {f0.tin} · {f0.phone || 'no phone'} · {f0.email || 'no email'}</p>
      <div className="glass table-wrap"><h2>Filing History</h2>
        <table><thead><tr><th>Assessment Year</th><th className="num">Gross Income</th><th className="num">Taxable Income</th><th className="num">Tax Payable</th><th className="num">APIT</th><th className="num">Balance</th><th>Status</th><th>Filed</th><th /></tr></thead>
          <tbody>{rows.map((f) => <tr key={f.id}><td>{f.assessmentYear}</td>
            <td className="num">{fmt(f.taxCalc?.grossEmployment || 0)}</td><td className="num">{money(f, f.taxCalc?.taxable)}</td><td className="num">{money(f, f.taxPayableCents)}</td>
            <td className="num">{fmt(f.taxCalc?.apit || 0)}</td><td className="num">{f.ruleVerified ? (f.balanceCents >= 0 ? fmt(f.balanceCents) : `Refund ${fmt(-f.balanceCents)}`) : '—'}</td>
            <td><StatusBadge s={f.status} /></td><td><small>{ts(f.filedAt)}</small></td><td><Link to={`/filings/${f.id}`}>Open</Link></td></tr>)}</tbody></table></div>
      {rows.length > 1 && <div className="glass table-wrap"><h2>Year-to-Year Comparison</h2>
        <table><thead><tr><th>Year</th><th className="num">Gross Δ vs previous</th><th className="num">Tax payable Δ vs previous</th></tr></thead>
          <tbody>{rows.map((f, i) => <tr key={f.id}><td>{f.assessmentYear}</td>
            <td className="num">{i ? delta(f.taxCalc?.grossEmployment || 0, rows[i - 1].taxCalc?.grossEmployment || 0) : '—'}</td>
            <td className="num">{i && f.ruleVerified && rows[i - 1].ruleVerified ? delta(f.taxPayableCents || 0, rows[i - 1].taxPayableCents || 0) : '—'}</td></tr>)}</tbody></table></div>}
      <Link className="btn" to="/new">Add another assessment year</Link>
    </>
  );
}
