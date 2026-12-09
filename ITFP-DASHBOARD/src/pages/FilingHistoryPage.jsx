import { useEffect, useState } from 'react';
import { listFilings } from '../services/firestoreService.js';
export default function FilingHistoryPage() {
  const [tin, setTin] = useState('');
  const [rows, setRows] = useState([]);
  const search = async () => { const all = await listFilings(); setRows(all.filter(f => (f.tin || '') === tin.trim())); };
  return (<div><h2>Filing History</h2><input placeholder="TIN" value={tin} onChange={e => setTin(e.target.value)} /><button onClick={search}>Search</button>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th>AY</th><th>Taxable Income</th><th>Tax Payable</th><th>APIT</th><th>Balance</th><th>Status</th><th>Filed Date</th></tr></thead><tbody>{rows.map(r => (<tr key={r.id}><td>{r.assessmentYear}</td><td>{(r.taxableIncome || 0).toFixed(2)}</td><td>{(r.taxPayable || 0).toFixed(2)}</td><td>{(r.apit || 0).toFixed(2)}</td><td>{(r.balanceTax || 0).toFixed(2)}</td><td>{r.status}</td><td>{r.filedAt?.seconds ? new Date(r.filedAt.seconds * 1000).toLocaleDateString() : '-'}</td></tr>))}</tbody></table></div>);
}