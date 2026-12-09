import { SUBMISSION_METHODS } from '../utils/f03Constants.js';

export default function F03RocSubmissionForm({
  data = {},
  staffList = [],
  errors = {},
  locked = false,
  onChange,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>ROC Submission Details (Internal Record)</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        Record manual ROC submission tracking after physical or e-ROC filing. Upload Form 03 and ROC Submission Receipt in Documents.
      </p>

      {errors.form03Doc && <div className="f03-alert f03-alert-warn">{errors.form03Doc}</div>}

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Submitted to ROC?</label>
          <select
            value={data.submittedToRoc || 'No'}
            onChange={(e) => onChange('submittedToRoc', e.target.value)}
            disabled={locked}
          >
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
          {errors.submittedToRoc && <span className="f03-err-text">{errors.submittedToRoc}</span>}
        </div>

        <div className="f03-field">
          <label>ROC Submission Date</label>
          <input
            type="date"
            value={data.rocSubmissionDate || ''}
            onChange={(e) => onChange('rocSubmissionDate', e.target.value)}
            disabled={locked}
          />
          {errors.rocSubmissionDate && <span className="f03-err-text">{errors.rocSubmissionDate}</span>}
        </div>

        <div className="f03-field">
          <label>ROC Reference Number</label>
          <input
            value={data.rocReferenceNumber || ''}
            onChange={(e) => onChange('rocReferenceNumber', e.target.value)}
            placeholder="ROC filing / tracking reference"
            disabled={locked}
          />
          {errors.rocReferenceNumber && <span className="f03-err-text">{errors.rocReferenceNumber}</span>}
        </div>

        <div className="f03-field">
          <label>Submission Method</label>
          <select
            value={data.submissionMethod || SUBMISSION_METHODS[0]}
            onChange={(e) => onChange('submissionMethod', e.target.value)}
            disabled={locked}
          >
            {SUBMISSION_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Staff Member Responsible</label>
          {staffList.length > 0 ? (
            <select
              value={data.responsibleStaff || ''}
              onChange={(e) => onChange('responsibleStaff', e.target.value)}
              disabled={locked}
            >
              <option value="">Select staff...</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
              {data.responsibleStaff && !staffList.some((s) => s.name === data.responsibleStaff) && (
                <option value={data.responsibleStaff}>{data.responsibleStaff}</option>
              )}
            </select>
          ) : (
            <input
              value={data.responsibleStaff || ''}
              onChange={(e) => onChange('responsibleStaff', e.target.value)}
              placeholder="Staff responsible for filing"
              disabled={locked}
            />
          )}
        </div>
      </div>

      <div className="f03-form-grid" style={{ marginTop: 14 }}>
        <div className="f03-field">
          <label>Submitted Documents Summary</label>
          <textarea
            rows={2}
            value={data.submittedDocuments || ''}
            onChange={(e) => onChange('submittedDocuments', e.target.value)}
            placeholder="e.g., Form 03, Certified Special Resolution, Prior Approval Copy"
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Submission Remarks</label>
          <textarea
            rows={2}
            value={data.submissionRemarks || ''}
            onChange={(e) => onChange('submissionRemarks', e.target.value)}
            placeholder="ROC counter or e-ROC portal notes"
            disabled={locked}
          />
        </div>
      </div>
    </div>
  );
}
