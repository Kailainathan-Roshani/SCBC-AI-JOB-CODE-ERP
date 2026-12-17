import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { subscribeFilings, subscribeCustomers, subscribeSettings } from '../lib/db.js';
import { ASSESSMENT_YEARS, STATUSES } from '../lib/workflow.js';
import { fmt, sum } from '../lib/money.js';
import { Loading, StatusBadge, Empty, ts } from '../components/UI.jsx';

export default function Dashboard() {
  const [all, setAll] = useState(null); const [cust, setCust] = useState(0); const [settings, setSettings] = useState(null);
  const [ay, setAy] = useState('all'); const [err, setErr] = useState(null);
  useEffect(() => {
    const onError = (e) => setErr(e.message);
    const unsubFilings = subscribeFilings((rows) => setAll(rows), onError);
    const unsubCustomers = subscribeCustomers((rows) => setCust(rows.length), onError);
    const unsubSettings = subscribeSettings((value) => setSettings(value), onError);
    return () => { unsubFilings(); unsubCustomers(); unsubSettings(); };
  }, []);
  const list = useMemo(() => (all ? all.filter((f) => ay === 'all' || f.assessmentYear === ay) : []), [all, ay]);
  if (err) return <div className="notice bad">Could not load data: {err}</div>;
  if (!all) return <Loading />;
  const by = (s) => list.filter((f) => f.status === s).length;
  const calc = list.filter((f) => f.ruleVerified);
  const excluded = list.length - calc.length;
  const stats = [['Total ITFP Customers', cust], [ay === 'all' ? 'Total Filings' : `Filings ${ay}`, list.length], ['Pending', by('Pending')], ['In Progress', by('In Progress')],
    ['Completed', by('Completed')], ['Filed', by('Filed')], ['Total Tax Payable (balance due)', fmt(sum(calc.map((f) => f.balanceCents > 0 ? f.balanceCents : 0)))],
    ['Total Refund Amount', fmt(sum(calc.map((f) => f.refundCents || 0)))]];
  const max = Math.max(1, ...STATUSES.map(by));
  const pending = list.filter((f) => ['Draft', 'Pending', 'In Progress'].includes(f.status));
  const years = [...new Set(all.map((f) => f.assessmentYear))].sort();
  const deadlines = (settings?.deadlines || []).filter((d) => d.label && d.date);
  return (
    <>
      <div className="row between"><h1>Dashboard</h1>
        <select style={{ width: 'auto' }} value={ay} onChange={(e) => setAy(e.target.value)}>
          <option value="all">All assessment years</option>{ASSESSMENT_YEARS.map((y) => <option key={y}>{y}</option>)}</select></div>
      {excluded > 0 && <div className="notice">{excluded} filing(s) excluded from tax totals because their tax rules are not verified.</div>}
      <div className="grid g4">{stats.map(([l, v]) => <div key={l} className="glass"><div className="stat">{v}<small>{l}</small></div></div>)}</div>
      <div className="grid g2">
        <div className="glass"><h2>Filing Status Overview</h2>
          {STATUSES.map((s) => <div key={s} style={{ margin: '.6rem 0' }}><div className="row between"><span>{s}</span><span className="muted">{by(s)}</span></div><div className="bar" style={{ width: `${(by(s) / max) * 100}%` }} /></div>)}</div>
        <div className="glass"><h2>Annual Filing Summary</h2>
          {years.length === 0 ? <Empty>No filings yet.</Empty> : <table><thead><tr><th>Year</th><th className="num">Filings</th><th className="num">Filed</th></tr></thead><tbody>
            {years.map((y) => { const l = all.filter((f) => f.assessmentYear === y); return <tr key={y}><td>{y}</td><td className="num">{l.length}</td><td className="num">{l.filter((f) => f.status === 'Filed').length}</td></tr>; })}</tbody></table>}</div>
      </div>
      <div className="grid g2">
        <div className="glass"><h2>Recently Updated Filings</h2>
          {list.length === 0 ? <Empty>No filings.</Empty> : <table><tbody>{list.slice(0, 6).map((f) => <tr key={f.id}><td><Link to={`/filings/${f.id}`}>{f.fullName}</Link><br /><small>{f.assessmentYear}</small></td><td><StatusBadge s={f.status} /></td><td><small>{ts(f.updatedAt)}</small></td></tr>)}</tbody></table>}</div>
        <div className="glass"><h2>Pending Filing List</h2>
          {pending.length === 0 ? <Empty>Nothing pending.</Empty> : <table><tbody>{pending.slice(0, 6).map((f) => <tr key={f.id}><td><Link to={`/filings/${f.id}`}>{f.fullName}</Link></td><td>{f.assessmentYear}</td><td><StatusBadge s={f.status} /></td></tr>)}</tbody></table>}</div>
      </div>
      <div className="grid g2">
        <div className="glass"><h2>Recent ITFP Customers</h2>
          {all.length === 0 ? <Empty>No customers yet.</Empty> : <table><tbody>{[...new Map(all.map((f) => [f.tin, f])).values()].slice(0, 6).map((f) => <tr key={f.tin}><td><Link to={`/customers/${f.tin}`}>{f.fullName}</Link></td><td>{f.tin}</td></tr>)}</tbody></table>}</div>
        <div className="glass"><h2>Upcoming Filing Deadlines</h2>
          {deadlines.length === 0 ? <Empty>No verified deadlines configured. Add them in Settings.</Empty> :
            <table><tbody>{deadlines.map((d, i) => <tr key={i}><td>{d.label}</td><td>{d.date}</td></tr>)}</tbody></table>}</div>
      </div>
    </>
  );
}
