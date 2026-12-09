import { useState } from 'react';
import { Field } from './ui';
import { isValidEmail, isValidPhone } from '../utils/validators';

export function validateStaff(v) {
  const e = {};
  if (!v.fullName.trim()) e.fullName = 'Full name is required.';
  if (!v.designation.trim()) e.designation = 'Designation is required.';
  if (v.phone.trim() && !isValidPhone(v.phone)) e.phone = 'Enter a valid Sri Lankan phone number.';
  if (v.email.trim() && !isValidEmail(v.email)) e.email = 'Enter a valid email address.';
  return e;
}

/** Add / edit form for a staff-directory entry (no passwords, no accounts). */
export default function StaffForm({ initial, onSubmit, onCancel, submitLabel = 'Save', busy }) {
  const [v, setV] = useState({ fullName: '', employeeId: '', designation: '', phone: '', email: '', ...(initial || {}) });
  const [tried, setTried] = useState(false);
  const errors = tried ? validateStaff(v) : {};
  const set = (k) => (val) => setV((x) => ({ ...x, [k]: val }));
  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(validateStaff(v)).length === 0) onSubmit(v);
  };
  return (
    <form onSubmit={submit} noValidate>
      <Field id="st-name" label="Full Name" required value={v.fullName} onChange={set('fullName')} error={errors.fullName} />
      <div className="grid g2">
        <Field id="st-emp" label="Employee ID (optional)" value={v.employeeId} onChange={set('employeeId')} />
        <Field id="st-des" label="Designation" required value={v.designation} onChange={set('designation')} error={errors.designation} />
        <Field id="st-phone" label="Phone Number (optional)" type="tel" value={v.phone} onChange={set('phone')} error={errors.phone} />
        <Field id="st-email" label="Email (optional)" type="email" value={v.email} onChange={set('email')} error={errors.email} />
      </div>
      <div className="row modal-actions">
        {onCancel && <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>}
        <button type="submit" className="btn btn-gold" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
