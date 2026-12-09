import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { runtime } from '../utils/constants';
import { emptyApplication } from '../utils/model';
import { normalizeRegNo, todayStr, validateApplication } from '../utils/validators';
import { isRegNoTaken, newApplicationId, saveApplication } from '../services/applicationsService';
import { useApplications } from '../services/ApplicationsContext';
import { Field } from '../components/ui';

/** Records the company details (Section A) and saves them as a Draft F03 record to continue later. */
export default function RegisterCompany() {
  const navigate = useNavigate();
  const { current } = useApplications();
  const [form, setForm] = useState(emptyApplication);
  const [tried, setTried] = useState(false);
  const [dup, setDup] = useState(null);
  const [saving, setSaving] = useState(false);
  const c = form.company;
  const key = normalizeRegNo(c.regNo);

  const errors = (() => {
    if (!tried) return {};
    const e = validateApplication({ ...form, documents: [] }, { mode: 'draft' });
    ['regNo', 'address', 'type'].forEach((k) => { if (!c[k].trim() && !e[`company.${k}`]) e[`company.${k}`] = 'This field is required to register a company.'; });
    if (dup && dup === key && !e['company.regNo']) e['company.regNo'] = 'Another application already uses this registration number.';
    return e;
  })();
  const set = (k) => (v) => setForm((f) => ({ ...f, company: { ...f.company, [k]: v } }));
  const field = (k, label, props = {}) => <Field id={`rc-${k}`} label={label} value={c[k]} onChange={set(k)} error={errors[`company.${k}`]} {...props} />;

  async function submit(e) {
    e.preventDefault();
    if (!current) { toast.error('Select who you are working as (bottom of the sidebar) first.'); return; }
    setTried(true);
    const errs = validateApplication({ ...form, documents: [] }, { mode: 'draft' });
    ['regNo', 'address', 'type'].forEach((k) => { if (!c[k].trim()) errs[`company.${k}`] = 'required'; });
    if (!errs['company.regNo']) {
      try {
        if (await isRegNoTaken(key)) { setDup(key); errs['company.regNo'] = 'duplicate'; }
      } catch (err) { toast.error(err.message); return; }
    }
    if (Object.keys(errs).length) { toast.error('Please fix the highlighted fields. Your entries have been kept.'); return; }
    setSaving(true);
    try {
      const id = await saveApplication({ id: newApplicationId(), before: null, form: { ...form, status: 'Draft' }, docs: [], staff: current });
      toast.success('Company registered as a Draft F03 record. Continue the filing now.');
      navigate(`/applications/${id}/edit`);
    } catch (err) { toast.error(`Save failed: ${err.message}`, { duration: 8000 }); } finally { setSaving(false); }
  }

  return (
    <form className="glass" noValidate onSubmit={submit} style={{ maxWidth: 900 }}>
      <h2>Register Company</h2>
      <p className="muted">Record the company’s details once. It is saved as a <strong>Draft</strong> F03 record that you can complete from New F03 Filing’s form (Edit). Today: {todayStr()}</p>
      <div className="grid g2">
        {field('name', 'Current Company Name', { required: true })}
        {field('regNo', 'Company Registration Number', { required: true, placeholder: 'PV 12345' })}
        {field('type', 'Company Type', { type: 'select', options: runtime.companyTypes, required: true })}
        {field('incorporationDate', 'Date of Incorporation', { type: 'date', max: todayStr() })}
      </div>
      {field('address', 'Registered Address', { type: 'textarea', rows: 2, required: true })}
      <div className="grid g2">
        {field('secretaryName', 'Company Secretary Name')}
        {field('secretaryPhone', 'Company Secretary Phone Number', { type: 'tel' })}
        {field('contactName', 'Contact Person Name')}
        {field('contactPhone', 'Contact Person Phone Number', { type: 'tel' })}
        {field('contactEmail', 'Contact Person Email Address', { type: 'email' })}
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={() => navigate('/companies')} disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn-gold" disabled={saving || !current}>{saving ? 'Saving…' : 'Register Company'}</button>
      </div>
    </form>
  );
}
