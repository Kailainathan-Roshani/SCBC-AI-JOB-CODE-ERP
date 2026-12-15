import { DetailRow, DetailSection } from '../DetailSection.jsx';
import { DOC_CATEGORIES } from '../../constants/f20Constants.js';
import { formatBytes } from '../../utils/format.js';

export default function Step4ReviewSubmit({ form, onJumpStep, duplicates = [], validationSummary }) {
  return (
    <>
      <h5 className="mb-1">Completeness Check &amp; Submission</h5>
      <p className="text-muted small mb-3">
        Review all entered client details, F20 operational information, and uploaded documents before submitting for administrative review (SOP Section 8, Steps 5–6).
      </p>

      {!validationSummary.ok && (
        <div className="alert alert-danger">
          <strong>Incomplete information:</strong> Please complete highlighted fields in step(s){' '}
          {validationSummary.stepsWithErrors.join(', ')} before submitting.
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="alert alert-warning">
          <strong>Duplicate Check Warning:</strong> Similar active application(s) exist ({duplicates.map((d) => d.refNo).join(', ')}). Confirm this is not a duplicate submission.
        </div>
      )}

      <DetailSection
        title="1. Client Information"
        right={<button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onJumpStep(1)}>Edit Step 1</button>}
      >
        <DetailRow label="Client Full Name" value={form.client.fullName} />
        <DetailRow label="Contact Number" value={form.client.contactNumber} />
        <DetailRow label="Email Address" value={form.client.email} />
        <DetailRow label="Address" value={form.client.address} />
        <DetailRow label="Identification No" value={form.client.identificationNo} />
        <DetailRow label="Service Reference" value={form.client.serviceReference} />
      </DetailSection>

      <DetailSection
        title="2. F20 Operational Details"
        right={<button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onJumpStep(2)}>Edit Step 2</button>}
      >
        <DetailRow label="Request Title" value={form.f20Details.requestTitle} />
        <DetailRow label="Category" value={form.f20Details.serviceCategory} />
        <DetailRow label="Priority" value={form.f20Details.priority} />
        <DetailRow label="Target Date" value={form.f20Details.targetDate} />
        <DetailRow label="Operational Scope" value={form.f20Details.description} />
        <DetailRow label="Internal Staff Notes" value={form.f20Details.internalNotes} />
      </DetailSection>

      <DetailSection
        title="3. Supporting Documents"
        right={<button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onJumpStep(3)}>Edit Step 3</button>}
      >
        {DOC_CATEGORIES.map((cat) => {
          const files = form.documents?.[cat.key] || [];
          return (
            <DetailRow
              key={cat.key}
              label={cat.label}
              value={
                files.length
                  ? files.map((f) => `${f.name} (${formatBytes(f.size)})`).join(', ')
                  : <span className={cat.required ? 'text-warning fw-semibold' : 'text-muted'}>{cat.required ? 'Document Pending' : 'None'}</span>
              }
            />
          );
        })}
      </DetailSection>
    </>
  );
}
