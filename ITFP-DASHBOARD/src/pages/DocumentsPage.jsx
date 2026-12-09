import { useEffect, useState } from 'react';
import { listFilings, listDocuments } from '../services/firestoreService.js';
export default function DocumentsPage() {
  const [filings, setFilings] = useState([]);
  const [selected, setSelected] = useState('');
  const [docs, setDocs] = useState([]);
  useEffect(() => { listFilings().then(setFilings); }, []);
  useEffect(() => { if (selected) listDocuments(selected).then(setDocs); }, [selected]);
  return (<div><h2>Documents</h2><select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Select filing</option>{filings.map(f => <option key={f.id} value={f.id}>{f.fullName} - {f.assessmentYear}</option>)}</select><ul>{docs.map(d => <li key={d.id}><a href={d.url} target="_blank" rel="noreferrer">{d.name}</a> ({d.category})</li>)}</ul></div>);
}