import { useEffect, useState } from 'react';
import { listFilings } from '../services/firestoreService.js';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
export default function ReportsPage() {
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [rows, setRows] = useState([]);
  useEffect(() => { listFilings(year).then(setRows); }, [year]);
  const exportCsv = () => { const header = 'Name,TIN,AY,Status,TaxPayable,Refund\n'; const body = rows.map(r => `${r.fullName},${r.tin},${r.assessmentYear},${r.status},${r.taxPayable || 0},${r.refundAmount || 0}`).join('\n'); const blob = new Blob([header + body], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'itfp-report.csv'; a.click(); };
  const totals = { filings: rows.length, taxPayable: rows.reduce((s, r) => s + (r.taxPayable || 0), 0), refund: rows.reduce((s, r) => s + (r.refundAmount || 0), 0), pending: rows.filter(r => r.status === 'Pending').length, completed: rows.filter(r => r.status === 'Completed').length, filed: rows.filter(r => r.status === 'Filed').length };
  return (<div><h2>Reports</h2><select value={year} onChange={e => setYear(e.target.value)}>{ASSESSMENT_YEARS.map(y => <option key={y}>{y}</option>)}</select><button onClick={exportCsv}>Export CSV</button><div>Filings: {totals.filings} | Tax Payable: {totals.taxPayable.toFixed(2)} | Refund: {totals.refund.toFixed(2)} | Pending: {totals.pending} | Completed: {totals.completed} | Filed: {totals.filed}</div></div>);
}