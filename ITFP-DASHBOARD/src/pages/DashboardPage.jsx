import { useEffect, useState } from 'react';
import { listCustomers, listFilings } from '../services/firestoreService.js';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';

export default function DashboardPage() {
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [stats, setStats] = useState({ customers: 0, filings: 0, pending: 0, inProgress: 0, completed: 0, filed: 0, taxPayable: 0, refund: 0 });
  const [recent, setRecent] = useState([]);
  useEffect(() => {
    (async () => {
      const [customers, filings] = await Promise.all([listCustomers(), listFilings(year)]);
      setStats({ customers: customers.length, filings: filings.length, pending: filings.filter(f => f.status === 'Pending').length, inProgress: filings.filter(f => f.status === 'In Progress').length, completed: filings.filter(f => f.status === 'Completed').length, filed: filings.filter(f => f.status === 'Filed').length, taxPayable: filings.reduce((s, f) => s + (f.taxPayable || 0), 0), refund: filings.reduce((s, f) => s + (f.refundAmount || 0), 0) });
      setRecent(filings.slice(0, 8));
    })();
  }, [year]);
  return (
    <div><h2>ITFP Dashboard</h2>
      <div style={{ marginBottom: 12 }}><label>Assessment Year: </label><select value={year} onChange={e => setYear(e.target.value)}>{ASSESSMENT_YEARS.map(y => <option key={y}>{y}</option>)}</select></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>{Object.entries(stats).map(([k, v]) => (<div key={k} style={{ padding: 12, border: '1px solid #333', borderRadius: 8 }}><div style={{ fontSize: 12, opacity: 0.7 }}>{k}</div><div style={{ fontSize: 20, fontWeight: 700 }}>{typeof v === 'number' && v % 1 !== 0 ? v.toFixed(2) : v}</div></div>))}</div>
      <h3 style={{ marginTop: 20 }}>Recently Updated Filings</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th>Name</th><th>TIN</th><th>Status</th><th>Tax Payable</th></tr></thead><tbody>{recent.map(f => (<tr key={f.id}><td>{f.fullName}</td><td>{f.tin}</td><td>{f.status}</td><td>{(f.taxPayable || 0).toFixed(2)}</td></tr>))}</tbody></table>
    </div>
  );
}