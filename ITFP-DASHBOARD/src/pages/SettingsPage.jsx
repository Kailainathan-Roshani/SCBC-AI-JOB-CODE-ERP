import { useEffect, useState } from 'react';
import { listTaxRules, saveTaxRules, getTaxRules } from '../services/firestoreService.js';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
export default function SettingsPage() {
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [json, setJson] = useState('');
  const [rules, setRules] = useState([]);
  useEffect(() => { listTaxRules().then(setRules); }, []);
  const load = async () => { const r = await getTaxRules(year); setJson(JSON.stringify(r || { verified: false, personalRelief: 0, slabs: [], sourceUrl: '', verifiedDate: '' }, null, 2)); };
  const save = async () => { try { await saveTaxRules(year, JSON.parse(json)); alert('Saved'); } catch (e) { alert('Invalid JSON'); } };
  return (<div><h2>Settings - Tax Rules</h2><select value={year} onChange={e => setYear(e.target.value)}>{ASSESSMENT_YEARS.map(y => <option key={y}>{y}</option>)}</select><button onClick={load}>Load</button><textarea value={json} onChange={e => setJson(e.target.value)} rows={16} cols={80} /><button onClick={save}>Save Rules</button><div>Existing: {rules.map(r => r.id).join(', ')}</div><p>Tax rules must be verified against official IRD sources before marking verified=true.</p></div>);
}