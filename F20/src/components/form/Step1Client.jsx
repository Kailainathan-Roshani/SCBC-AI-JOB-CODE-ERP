import Field from '../Field.jsx';
import { getIn } from '../../utils/objectPath.js';

export default function Step1Client({ form, update, errors, disabled, duplicates = [] }) {
  const f = (path, label, extra = {}) => (
    <Field
      label={label}
      value={getIn(form, path, '')}
      onChange={(v) => update(path, v)}
      error={errors[path]}
      disabled={disabled}
      {...extra}
    />
  );

  return (
    <>
      <h5 className="mb-1">Client Information</h5>
      <p className="text-muted small mb-3">
        Record client details collected for the F20 operational request (SOP Section 5).
      </p>

      {duplicates.length > 0 && (
        <div className="alert alert-warning py-2">
          <strong>Potential duplicate detected:</strong> Active F20 application(s) already exist for this client/subject:{' '}
          {duplicates.map((d) => `${d.refNo} (${d.status})`).join(', ')}. Verify before creating a duplicate record.
        </div>
      )}

      <div className="row g-3">
        {f('client.fullName', 'Client Full Name', { required: true })}
        {f('client.contactNumber', 'Contact Number', { required: true, type: 'tel', placeholder: 'e.g. +94 77 123 4567' })}
        {f('client.email', 'Email Address', { required: true, type: 'email', placeholder: 'client@example.com' })}
        {f('client.identificationNo', 'Client Identification (NIC / Passport)', {
          help: 'Optional — enter where applicable (e.g. 123456789V, 12-digit NIC, or passport number).',
        })}
        {f('client.address', 'Residential / Business Address', { required: true, type: 'textarea', rows: 3, col: 'col-12' })}
        {f('client.serviceReference', 'Service-Related Reference Info', {
          col: 'col-12',
          help: 'Optional internal or client reference number, if applicable.',
        })}
      </div>
    </>
  );
}
