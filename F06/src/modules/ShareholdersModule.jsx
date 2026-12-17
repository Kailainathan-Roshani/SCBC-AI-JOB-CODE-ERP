import React, { useEffect, useState } from 'react';
import { Pencil, Trash2, Users } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { EMPTY_SHAREHOLDER } from '../constants/formModules';
import { useForm06 } from '../context/Form06Context';
import { validateShareholder } from '../utils/validation';

export default function ShareholdersModule() {
  const {
    bundle,
    formEpoch,
    saving,
    saveShareholder,
    deleteShareholder,
    goToStep,
    registerSaveHandler,
    addFlash,
  } = useForm06();
  const [form, setForm] = useState(EMPTY_SHAREHOLDER);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(EMPTY_SHAREHOLDER);
    setEditingId(null);
    setErrors({});
  }, [formEpoch]);

  useEffect(() => registerSaveHandler(() => {
    const blank = !editingId && !String(form.fullName || '').trim() && !String(form.nicOrPassport || '').trim() && !String(form.address || '').trim();
    if (blank) {
      addFlash('Saved shareholders stay on this notice. Fill the form to add another.', 'info');
      return null;
    }
    return onSave();
  }), [addFlash, editingId, form, registerSaveHandler, saving]);

  const onChange = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    if (Object.keys(errors).length) setErrors(validateShareholder(next));
  };

  const reset = () => {
    setForm(EMPTY_SHAREHOLDER);
    setEditingId(null);
    setErrors({});
  };

  const onSave = async (event) => {
    event?.preventDefault();
    const nextErrors = validateShareholder(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const result = await saveShareholder(form, editingId);
    if (result?.errors && Object.keys(result.errors).length) setErrors(result.errors);
    if (result?.ok) reset();
  };

  const edit = (row) => {
    setEditingId(row.id);
    setForm({
      fullName: row.fullName || '',
      nicOrPassport: row.nicOrPassport || '',
      address: row.address || '',
      phone: row.phone || '',
      email: row.email || '',
    });
    setErrors({});
  };

  return (
    <div className="grid">
      <form className="glass reveal" onSubmit={onSave} noValidate>
        <fieldset className="plain" disabled={saving}>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}><Users size={20} /></span>
            <div>
              <h3 style={{ margin: 0 }}>{editingId ? 'Edit Shareholder' : 'Add Shareholder'}</h3>
              <small>Stored in Firestore collection form06Shareholders</small>
            </div>
          </div>
          <div className="grid g2">
            <Field id="fullName" label="Shareholder Name *" error={errors.fullName}>
              <input id="fullName" value={form.fullName} onChange={onChange('fullName')} onBlur={() => setErrors(validateShareholder(form))} />
            </Field>
            <Field id="nicOrPassport" label="NIC Number *" error={errors.nicOrPassport}>
              <input id="nicOrPassport" value={form.nicOrPassport} onChange={onChange('nicOrPassport')} onBlur={() => setErrors(validateShareholder(form))} placeholder="12 digits or 9 digits + V/X" />
            </Field>
            <Field id="phone" label="Contact Phone" error={errors.phone}>
              <input id="phone" type="tel" value={form.phone} onChange={onChange('phone')} onBlur={() => setErrors(validateShareholder(form))} placeholder="0771234567" />
            </Field>
            <Field id="email" label="Contact Email" error={errors.email}>
              <input id="email" type="email" value={form.email} onChange={onChange('email')} onBlur={() => setErrors(validateShareholder(form))} placeholder="name@company.lk" />
            </Field>
          </div>
          <Field id="address" label="Address *" error={errors.address}>
            <textarea id="address" rows={3} value={form.address} onChange={onChange('address')} onBlur={() => setErrors(validateShareholder(form))} />
          </Field>
          <div className="row">
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {editingId ? 'Update Shareholder' : 'Add Shareholder'}
            </button>
            {editingId && (
              <button type="button" className="btn" onClick={reset}>Cancel edit</button>
            )}
          </div>
        </fieldset>
      </form>

      <div className="glass">
        <h3>Shareholders on this notice</h3>
        {bundle.shareholders.length === 0 ? (
          <p>No shareholders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>NIC / Passport</th>
                  <th>Address</th>
                  <th>Contact</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {bundle.shareholders.map((row) => (
                  <tr key={row.id}>
                    <td>{row.fullName}</td>
                    <td>{row.nicOrPassport}</td>
                    <td>{row.address}</td>
                    <td>{[row.phone, row.email].filter(Boolean).join(' · ') || '—'}</td>
                    <td>
                      <div className="row">
                        <button type="button" className="btn btn-sm" onClick={() => edit(row)}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteShareholder(row.id)}><Trash2 size={14} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ModuleFooter
          showSave={false}
          continueLabel="Continue"
          saving={saving}
          onPrev={() => goToStep(1)}
          onContinue={() => goToStep(3)}
        />
      </div>
    </div>
  );
}
