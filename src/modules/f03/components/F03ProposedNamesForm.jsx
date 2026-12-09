export default function F03ProposedNamesForm({
  data = {},
  errors = {},
  locked = false,
  onChange,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Section B – Proposed Company Name Details</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        Enter at least one proposed company name (up to 3 choices in order of preference).
      </p>

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Proposed Company Name 1<span className="req">*</span></label>
          <input
            value={data.proposedName1 || ''}
            onChange={(e) => onChange('proposedName1', e.target.value)}
            placeholder="First preference name"
            disabled={locked}
          />
          {errors.proposedName1 && <span className="f03-err-text">{errors.proposedName1}</span>}
        </div>

        <div className="f03-field">
          <label>Proposed Company Name 2 (Optional)</label>
          <input
            value={data.proposedName2 || ''}
            onChange={(e) => onChange('proposedName2', e.target.value)}
            placeholder="Second preference name"
            disabled={locked}
          />
          {errors.proposedName2 && <span className="f03-err-text">{errors.proposedName2}</span>}
        </div>

        <div className="f03-field">
          <label>Proposed Company Name 3 (Optional)</label>
          <input
            value={data.proposedName3 || ''}
            onChange={(e) => onChange('proposedName3', e.target.value)}
            placeholder="Third preference name"
            disabled={locked}
          />
        </div>
      </div>

      <div className="f03-form-grid" style={{ marginTop: 14 }}>
        <div className="f03-field">
          <label>Reason for Company Name Change</label>
          <textarea
            rows={2}
            value={data.reasonForChange || ''}
            onChange={(e) => onChange('reasonForChange', e.target.value)}
            placeholder="Business rebranding, ownership change, scope expansion..."
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Additional Remarks</label>
          <textarea
            rows={2}
            value={data.remarks || ''}
            onChange={(e) => onChange('remarks', e.target.value)}
            placeholder="Notes regarding proposed names"
            disabled={locked}
          />
        </div>
      </div>
    </div>
  );
}
