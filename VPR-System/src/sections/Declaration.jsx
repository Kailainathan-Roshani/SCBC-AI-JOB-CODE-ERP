import { Link } from 'react-router-dom';
import FormField from '../components/FormField';

export default function Declaration({ data, formState, errors = {}, onChange, onPreviewReview }) {
  return (
    <div>
      <div className="notice">
        Please verify your details across all sections before submitting. You can inspect a
        full read-only summary before final Firestore submission.
      </div>

      <div className="calc-strip">
        <div className="calc-row">
          <span>Applicant Name</span>
          <strong>{formState.personal.fullName || 'Not entered'}</strong>
        </div>
        <div className="calc-row">
          <span>Visa Destination &amp; Type</span>
          <strong>
            {formState.visa.destination || '—'} ({formState.visa.visaType || '—'})
          </strong>
        </div>
        <div className="calc-row">
          <span>Employment Status</span>
          <strong>{formState.employment.status || '—'}</strong>
        </div>
        <div className="calc-row">
          <span>Supporting Documents Attached</span>
          <strong>{formState.documents.length} file(s)</strong>
        </div>
      </div>

      <div className="form-grid">
        <div className={`field span-2${errors.accepted ? ' has-error' : ''}`}>
          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(data.accepted)}
              onChange={(e) => onChange({ accepted: e.target.checked })}
            />
            <span>
              I hereby declare that all information provided in this Visa Purpose Report
              application and the attached supporting documents are true, complete, and
              accurate to the best of my knowledge.
            </span>
          </label>
          {errors.accepted && <p className="err">{errors.accepted}</p>}
        </div>

        <FormField
          label="Applicant Digital Signature (Type Full Name)"
          error={errors.signature}
          required
          span2
        >
          <input
            type="text"
            value={data.signature}
            onChange={(e) => onChange({ signature: e.target.value })}
            placeholder="Type your full name as signature"
          />
        </FormField>
      </div>

      <div className="row between" style={{ marginTop: '.5rem' }}>
        <button type="button" className="btn btn-sm" onClick={onPreviewReview}>
          Review All Entered Data
        </button>
        <Link to="/review" className="muted">
          Employee Review Console →
        </Link>
      </div>
    </div>
  );
}
