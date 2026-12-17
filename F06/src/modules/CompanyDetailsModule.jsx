import React, { useEffect, useState } from 'react';
import { Building2, Trash2 } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { COMPANY_TYPES, EMPTY_COMPANY } from '../constants/formModules';
import { useForm06 } from '../context/Form06Context';
import { validateCompany } from '../utils/validation';

export default function CompanyDetailsModule() {
  const { bundle, applicationId, formEpoch, saving, saveCompany, removeNotice, goToStep, registerSaveHandler } = useForm06();
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({ ...EMPTY_COMPANY, ...(bundle.company || {}) });
    setErrors({});
  }, [formEpoch]);

  useEffect(() => registerSaveHandler(() => save(false)), [form, registerSaveHandler, saving]);

  const onChange = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    if (Object.keys(errors).length) setErrors(validateCompany(next));
  };

  const save = async (goNext) => {
    const nextErrors = validateCompany(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    await saveCompany(form, { goNext });
  };

  return (
    <form className="glass reveal" onSubmit={(event) => { event.preventDefault(); save(true); }} noValidate>
      <fieldset className="plain" disabled={saving}>
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row">
            <span className="card-icon" style={{ marginBottom: 0 }}><Building2 size={20} /></span>
            <div>
              <h3 style={{ margin: 0 }}>Company Details</h3>
              <small>Stored in Firestore collection form06Companies</small>
            </div>
          </div>
          {applicationId && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => removeNotice(applicationId)}>
              <Trash2 size={14} />
              Delete Notice
            </button>
          )}
        </div>

        <div className="grid g2">
          <Field id="companyName" label="Company Name *" error={errors.companyName}>
            <input id="companyName" value={form.companyName} onChange={onChange('companyName')} onBlur={() => setErrors(validateCompany(form))} placeholder="Registered company name" />
          </Field>
          <Field id="registrationNumber" label="Company Registration Number *" error={errors.registrationNumber}>
            <input id="registrationNumber" value={form.registrationNumber} onChange={onChange('registrationNumber')} placeholder="e.g. PV 00234567" />
          </Field>
          <Field id="companyType" label="Company Type *" error={errors.companyType}>
            <select id="companyType" value={form.companyType} onChange={onChange('companyType')}>
              <option value="">Select company type</option>
              {COMPANY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
          <Field id="incorporationDate" label="Incorporation Date *" error={errors.incorporationDate}>
            <input id="incorporationDate" type="date" value={form.incorporationDate || ''} onChange={onChange('incorporationDate')} />
          </Field>
        </div>
        <Field id="companyAddress" label="Company Address *" error={errors.companyAddress}>
          <textarea id="companyAddress" rows={3} value={form.companyAddress} onChange={onChange('companyAddress')} onBlur={() => setErrors(validateCompany(form))} placeholder="Registered office address" />
        </Field>

        <ModuleFooter
          showPrev={false}
          saving={saving}
          onSave={() => save(false)}
          onContinue={() => save(true)}
        />
        <button type="button" className="btn btn-sm no-print" onClick={() => goToStep(1)}>Skip to share issue</button>
      </fieldset>
    </form>
  );
}
