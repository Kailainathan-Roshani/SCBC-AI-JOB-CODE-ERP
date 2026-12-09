import Field from '../Field.jsx';
import { PRIORITIES, SERVICE_CATEGORIES } from '../../constants/f20Constants.js';
import { getIn } from '../../utils/objectPath.js';

export default function Step2Details({ form, update, errors, disabled }) {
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
      <h5 className="mb-1">F20 Application Details</h5>
      <p className="text-muted small mb-3">
        Enter the internal operational scope, priority, and notes for this F20 record (SOP Section 6 &amp; 8).
      </p>
      <div className="row g-3">
        {f('f20Details.requestTitle', 'Service Subject / Request Title', {
          required: true,
          col: 'col-12',
          placeholder: 'Concise summary of the F20 service request',
        })}
        {f('f20Details.serviceCategory', 'Operational Category', {
          required: true,
          type: 'select',
          options: SERVICE_CATEGORIES,
        })}
        {f('f20Details.priority', 'Priority', {
          required: true,
          type: 'select',
          options: PRIORITIES,
        })}
        {f('f20Details.targetDate', 'Target Completion Date', {
          type: 'date',
          help: 'Optional internal target date.',
        })}
        {f('f20Details.description', 'Operational Scope & Details', {
          required: true,
          type: 'textarea',
          rows: 4,
          col: 'col-12',
          placeholder: 'Describe the client requirements, deliverables, and internal actions needed',
        })}
        {f('f20Details.internalNotes', 'Internal Staff Notes', {
          type: 'textarea',
          rows: 3,
          col: 'col-12',
          placeholder: 'Optional staff remarks or verification notes',
        })}
      </div>
    </>
  );
}
