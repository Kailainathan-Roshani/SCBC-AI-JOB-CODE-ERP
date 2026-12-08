import { useState } from 'react';
import toast from 'react-hot-toast';
import { Lock, Save } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { saveSettings } from '../services/settingsService';
import {
  DOC_CATEGORIES, MAX_FILE_MB_LIMIT, STATUSES, formatRefNo, normalizeSettings,
} from '../utils/constants';
import { Field } from '../components/ui';

function SettingsForm({ settings, current }) {
  const [labels, setLabels] = useState(() => Object.fromEntries(STATUSES.map((s) => [s, settings.statusLabels[s] || ''])));
  const [types, setTypes] = useState(settings.companyTypes.join('\n'));
  const [checklist, setChecklist] = useState(settings.docChecklist);
  const [maxMb, setMaxMb] = useState(String(settings.maxFileMb));
  const [prefixes, setPrefixes] = useState(settings.regPrefixes.join(', '));
  const [ref, setRef] = useState(settings.refFormat);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const toggle = (status, key) => setChecklist((c) => {
    const cur = new Set(c[status] || []);
    cur.has(key) ? cur.delete(key) : cur.add(key);
    return { ...c, [status]: DOC_CATEGORIES.map((d) => d.key).filter((k) => cur.has(k)) };
  });

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    const typeList = types.split('\n').map((t) => t.trim()).filter(Boolean);
    if (!typeList.length) errs.types = 'Keep at least one company type.';
    if (new Set(typeList.map((t) => t.toLowerCase())).size !== typeList.length) errs.types = 'Company types must be unique.';
    const mb = Number(maxMb);
    if (!(mb >= 0.1 && mb <= MAX_FILE_MB_LIMIT)) errs.maxMb = `Enter a size between 0.1 and ${MAX_FILE_MB_LIMIT} MB.`;
    const prefixList = prefixes.split(',').map((p) => p.trim().toUpperCase()).filter(Boolean);
    if (!prefixList.length || prefixList.some((p) => !/^[A-Z]{1,6}$/.test(p))) errs.prefixes = 'Use letters only, separated by commas (e.g. PV, PB, PBS).';
    const digits = Number(ref.digits);
    if (!(Number.isInteger(digits) && digits >= 3 && digits <= 8)) errs.digits = 'Use 3 to 8 digits.';
    if (!/^[A-Za-z0-9]{1,8}$/.test(ref.prefix || '')) errs.prefix = 'Letters/numbers only, up to 8 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error('Please fix the highlighted settings.'); return; }
    if (!current) { toast.error('Select who you are working as before changing settings.'); return; }

    const after = normalizeSettings({
      statusLabels: Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)),
      companyTypes: typeList, docChecklist: checklist, maxFileMb: mb, regPrefixes: prefixList,
      refFormat: { prefix: ref.prefix, includeYear: Boolean(ref.includeYear), digits },
    });
    setSaving(true);
    try {
      const changed = await saveSettings(settings, after, current);
      toast.success(changed ? 'Settings saved and recorded in the audit log.' : 'No changes to save.');
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <section className="glass">
        <h2><Lock size={18} className="inline-icon" aria-hidden="true" /> Legal requirements (fixed)</h2>
        <ul className="plain-bullets">
          <li>A company name change needs a <strong>special resolution</strong> and the Registrar of Companies’ <strong>prior written approval</strong>.</li>
          <li>The status workflow (Draft → … → Completed) and its stage checks cannot be edited here.</li>
          <li>The current and proposed names must differ; approval/completion are never set automatically.</li>
        </ul>
        <p className="muted"><small>Everything below is an office preference and can be changed. Each change is written to the Audit Logs.</small></p>
      </section>

      <section className="glass">
        <h2>Application status labels</h2>
        <p className="muted">Change how a status is displayed. Leave blank to use the default.</p>
        <div className="grid g3">
          {STATUSES.map((s) => <Field key={s} id={`lbl-${s}`} label={s} value={labels[s]} placeholder={s} onChange={(v) => setLabels((l) => ({ ...l, [s]: v }))} />)}
        </div>
      </section>

      <section className="glass">
        <h2>Company type options</h2>
        <Field id="types" type="textarea" rows={5} label="One per line" value={types} onChange={setTypes} error={errors.types} />
      </section>

      <section className="glass">
        <h2>Document checklist</h2>
        <p className="muted">Documents required before an application can be placed in each status.</p>
        <div className="table-wrap"><table className="checklist">
          <thead><tr><th>Status</th>{DOC_CATEGORIES.map((d) => <th key={d.key}>{d.label}</th>)}</tr></thead>
          <tbody>{STATUSES.map((s) => (
            <tr key={s}><td>{s}</td>{DOC_CATEGORIES.map((d) => (
              <td key={d.key}><input type="checkbox" aria-label={`${d.label} required for ${s}`} checked={(checklist[s] || []).includes(d.key)} onChange={() => toggle(s, d.key)} /></td>))}</tr>))}
          </tbody>
        </table></div>
      </section>

      <section className="glass">
        <h2>Basic validation settings</h2>
        <div className="grid g2">
          <Field id="maxmb" type="number" label="Maximum document size (MB)" min="0.1" max={MAX_FILE_MB_LIMIT} step="0.1" value={maxMb} onChange={setMaxMb} error={errors.maxMb} hint="File types stay fixed to PDF, JPG, JPEG and PNG." />
          <Field id="prefixes" label="Accepted registration-number prefixes" value={prefixes} onChange={setPrefixes} error={errors.prefixes} hint="Comma-separated, e.g. PV, PB, PBS" />
        </div>
      </section>

      <section className="glass">
        <h2>Application reference number format</h2>
        <div className="grid g3">
          <Field id="ref-prefix" label="Prefix" value={ref.prefix} onChange={(v) => setRef((r) => ({ ...r, prefix: v }))} error={errors.prefix} />
          <Field id="ref-digits" type="number" label="Number of digits" min="3" max="8" value={ref.digits} onChange={(v) => setRef((r) => ({ ...r, digits: v }))} error={errors.digits} />
          <div className="field"><span>Include year</span><label className="check"><input type="checkbox" checked={Boolean(ref.includeYear)} onChange={(e) => setRef((r) => ({ ...r, includeYear: e.target.checked }))} /> Yes</label></div>
        </div>
        <p className="muted">Next reference will look like: <strong>{formatRefNo(1, new Date().getFullYear(), { ...ref, digits: Number(ref.digits) || 4 })}</strong>. Existing references do not change.</p>
      </section>

      <div className="form-actions">
        <button type="submit" className="btn btn-gold" disabled={saving || !current}><Save size={16} aria-hidden="true" /> {saving ? 'Saving…' : 'Save Settings'}</button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { settings, current, loading } = useApplications();
  if (loading) return null;
  // key: re-initialise the form when saved settings change elsewhere
  return <SettingsForm key={JSON.stringify(settings)} settings={settings} current={current} />;
}
