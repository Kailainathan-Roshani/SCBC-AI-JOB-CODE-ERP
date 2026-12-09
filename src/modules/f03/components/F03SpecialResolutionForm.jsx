import { MEETING_TYPES } from '../utils/f03Constants.js';

export default function F03SpecialResolutionForm({
  data = {},
  errors = {},
  locked = false,
  onChange,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Special Resolution Details</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        When Special Resolution Passed is Yes, Resolution Date is required. Upload the signed copy in Documents under &quot;Special Resolution&quot;.
      </p>

      {errors.specialResolutionDoc && (
        <div className="f03-alert f03-alert-warn">{errors.specialResolutionDoc}</div>
      )}

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Special Resolution Passed?</label>
          <select
            value={data.specialResolutionPassed || 'No'}
            onChange={(e) => onChange('specialResolutionPassed', e.target.value)}
            disabled={locked}
          >
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
          {errors.specialResolutionPassed && <span className="f03-err-text">{errors.specialResolutionPassed}</span>}
        </div>

        <div className="f03-field">
          <label>
            Resolution Date
            {data.specialResolutionPassed === 'Yes' && <span className="req">*</span>}
          </label>
          <input
            type="date"
            value={data.resolutionDate || ''}
            onChange={(e) => onChange('resolutionDate', e.target.value)}
            disabled={locked}
          />
          {errors.resolutionDate && <span className="f03-err-text">{errors.resolutionDate}</span>}
        </div>

        <div className="f03-field">
          <label>Meeting Type</label>
          <select
            value={data.meetingType || MEETING_TYPES[0]}
            onChange={(e) => onChange('meetingType', e.target.value)}
            disabled={locked}
          >
            {MEETING_TYPES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Meeting Reference</label>
          <input
            value={data.meetingReference || ''}
            onChange={(e) => onChange('meetingReference', e.target.value)}
            placeholder="Minutes / Resolution ref."
            disabled={locked}
          />
        </div>
      </div>

      <div className="f03-form-grid" style={{ marginTop: 14 }}>
        <div className="f03-field">
          <label>Resolution Details</label>
          <textarea
            rows={2}
            value={data.resolutionDetails || ''}
            onChange={(e) => onChange('resolutionDetails', e.target.value)}
            placeholder="Summary of special resolution passed"
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Internal Remarks</label>
          <textarea
            rows={2}
            value={data.internalRemarks || ''}
            onChange={(e) => onChange('internalRemarks', e.target.value)}
            placeholder="Internal staff verification notes"
            disabled={locked}
          />
        </div>
      </div>
    </div>
  );
}
