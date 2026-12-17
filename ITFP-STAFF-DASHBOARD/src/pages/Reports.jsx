import React, { useEffect, useMemo, useState } from 'react';
import { listFilings } from '../lib/db.js';
import { ASSESSMENT_YEARS } from '../lib/workflow.js';
import { fmt, sum, centsToStr } from '../lib/money.js';
import { Loading, Empty } from '../components/UI.jsx';

const base = (f) => [f.fullName, f.nic, f.tin, f.employerNames || '', f.assessmentYear, f.status];
const BH = ['Customer', 'NIC', 'TIN', 'Employer', 'Year', 'Status'];
const tax = (f) => (f.ruleVerified ? [centsToStr(f.taxPayableCents || 0), centsToStr(f.refundCents || 0)] : ['unverified', 'unverified']);
const REPORTS = {
  'Assessment Year-wise Filing': { h: [...BH], r: (l) => l.map(base) },
  'Total Customer': { h: ['Customer', 'NIC', 'TIN', 'Years filed'], r: (l) => [...new Map(l.map((f) => [f.tin, f])).values()].map((f) => [f.fullName, f.nic, f.tin, l.filter((x) => x.tin === f.tin).map((x) => x.assessmentYear).join(', ')]) },
  'Pending Filing': { h: BH, r: (l) => l.filter((f) => ['Draft', 'Pending', 'In Progress'].includes(f.status)).map(base) },
  'Completed Filing': { h: BH, r: (l) => l.filter((f) => f.status === 'Completed').map(base) },
  'Filed Return': { h: [...BH, 'Reference'], r: (l) => l.filter((f) => f.status === 'Filed').map((f) => [...base(f), f.filingReference || '']) },
  'Total Tax Payable': { h: [...BH, 'Tax Payable (LKR)'], r: (l) => l.map((f) => [...base(f), tax(f)[0]]) },
  Refund: { h: [...BH, 'Refund (LKR)'], r: (l) => l.filter((f) => f.ruleVerified && f.refundCents > 0).map((f) => [...base(f), tax(f)[1]]) },
  'Employer-wise Summary': { h: ['Employer', 'Filings', 'Total tax payable (verified only, LKR)'], r: (l) => {
    const m = {}; l.forEach((f) => (f.employerNames || '(none)').split(' | ').forEach((e) => { (m[e] ||= []).push(f); }));
    return Object.entries(m).map(([e, fs]) => [e, fs.length, centsToStr(sum(fs.filter((f) => f.ruleVerified).map((f) => f.taxPayableCents || 0)))]); } },
};
const csv = (h, rows) => [h, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');

export default function Reports() {
  const [all, setAll] = useState(null); const [err, setErr] = useState(null); const [name, setName] = useState(Object.keys(REPORTS)[0]); const [ay, setAy] = useState('');
  useEffect(() => { listFilings().then(setAll).catch((e) => setErr(e.message)); }, []);
  const out = useMemo(() => { if (!all) return null; const l = all.filter((f) => !ay || f.assessmentYear === ay); return REPORTS[name].r(l); }, [all, name, ay]);
  if (err) return <div className="notice bad">{err}</div>; if (!all) return <Loading />;
  const download = () => { const b = new Blob([csv(REPORTS[name].h, out)], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${name.replace(/\W+/g, '_')}_${ay.replace('/', '-') || 'all'}.csv`; a.click(); URL.revokeObjectURL(a.href); };
  return <><h1>Reports</h1>
    <div className="glass row"><select style={{ width: 'auto' }} value={name} onChange={(e) => setName(e.target.value)}>{Object.keys(REPORTS).map((k) => <option key={k}>{k}</option>)}</select>
      <select style={{ width: 'auto' }} value={ay} onChange={(e) => setAy(e.target.value)}><option value="">All years</option>{ASSESSMENT_YEARS.map((y) => <option key={y}>{y}</option>)}</select>
      <button className="btn btn-gold right" onClick={download} disabled={!out.length}>Export CSV</button></div>
    <div className="glass table-wrap">{out.length === 0 ? <Empty>No records for this report.</Empty> :
      <table><thead><tr>{REPORTS[name].h.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{out.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table>}
      <small>Tax figures show only for filings whose tax rules are verified.</small></div></>;
}
