import { useEffect, useState } from 'react';
import { listCustomers } from '../services/firestoreService.js';
export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  useEffect(() => { listCustomers().then(setCustomers); }, []);
  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    const match = !q || (c.fullName || '').toLowerCase().includes(q) || (c.nic || '').includes(q) || (c.tin || '').includes(q) || (c.employerName || '').toLowerCase().includes(q);
    const y = !yearFilter || c.assessmentYear === yearFilter;
    const s = !statusFilter || c.status === statusFilter;
    return match && y && s;
  });
  return (
    <div><h2>Customers</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input placeholder="Search name/NIC/TIN/employer" value={search} onChange={e => setSearch(e.target.value)} />
        <input placeholder="Assessment Year" value={yearFilter} onChange={e => setYearFilter(e.target.value)} />
        <input placeholder="Status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} />
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr><th>Name</th><th>NIC</th><th>TIN</th><th>Employer</th><th>AY</th><th>Status</th><th>Tax Payable</th><th>Refund</th></tr></thead><tbody>{filtered.map(c => (<tr key={c.id}><td>{c.fullName}</td><td>{c.nic}</td><td>{c.tin}</td><td>{c.employerName}</td><td>{c.assessmentYear}</td><td>{c.status}</td><td>{(c.taxPayable || 0).toFixed(2)}</td><td>{(c.refundAmount || 0).toFixed(2)}</td></tr>))}</tbody></table>
    </div>
  );
}