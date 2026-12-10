import { useState } from 'react';
import { recordCustomsTracking } from '../services/curService.js';
import { todayISO } from '../utils/format.js';
import { trackingStepFor } from '../utils/workflow.js';
import Field from './Field.jsx';

export default function StaffTrackingPanel({ app, user }) {
  const step = trackingStepFor(app, user);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!step) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');
    try {
      await recordCustomsTracking(app, user, values);
      setValues({});
    } catch (err) {
      setErrors(err?.errors || {});
      setMessage(err?.message || 'Failed to save Customs tracking update.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card border-primary mb-3">
      <div className="card-header bg-primary-subtle">
        <strong>{step.title}</strong>
      </div>
      <form className="card-body" onSubmit={handleSubmit} noValidate>
        <p className="text-muted mb-3">
          {step.description} Next status: <strong>{step.to}</strong>
        </p>
        {message && (
          <div className="alert alert-danger py-2" role="alert">
            {message}
          </div>
        )}
        <div className="row g-3 mb-3">
          {step.fields.map((field) => (
            <Field
              key={field.name}
              label={field.label}
              type={field.type}
              required={field.required}
              value={values[field.name] ?? ''}
              error={errors[field.name]}
              disabled={busy}
              onChange={(val) => setValues((prev) => ({ ...prev, [field.name]: val }))}
              help={field.type === 'date' ? `On or before ${todayISO()}` : ''}
            />
          ))}
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving...' : `Save & Move to "${step.to}"`}
        </button>
      </form>
    </div>
  );
}
