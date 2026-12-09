import { APPROVAL_STATUSES, YES_NO_NOT_CONFIRMED } from '../utils/f03Constants.js';

export default function F03ApprovalForm({
  data = {},
  errors = {},
  locked = false,
  onChange,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Approval &amp; Completion Details</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        Record ROC approval, new company certificate, and public notice confirmation. Upload &quot;New Company Certificate&quot; and &quot;Public Notice Evidence&quot; in Documents.
      </p>

      {errors.newCertDoc && <div className="f03-alert f03-alert-warn">{errors.newCertDoc}</div>}

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Approval Status</label>
          <select
            value={data.approvalStatus || APPROVAL_STATUSES[0]}
            onChange={(e) => onChange('approvalStatus', e.target.value)}
            disabled={locked}
          >
            {APPROVAL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Approval Date</label>
          <input
            type="date"
            value={data.approvalDate || ''}
            onChange={(e) => onChange('approvalDate', e.target.value)}
            disabled={locked}
          />
          {errors.approvalDate && <span className="f03-err-text">{errors.approvalDate}</span>}
        </div>

        <div className="f03-field">
          <label>Approved Company Name</label>
          <input
            value={data.approvedCompanyName || ''}
            onChange={(e) => onChange('approvedCompanyName', e.target.value)}
            placeholder="Final approved new company name"
            disabled={locked}
          />
          {errors.approvedCompanyName && <span className="f03-err-text">{errors.approvedCompanyName}</span>}
        </div>

        <div className="f03-field">
          <label>Approval Reference Number</label>
          <input
            value={data.approvalReferenceNumber || ''}
            onChange={(e) => onChange('approvalReferenceNumber', e.target.value)}
            placeholder="ROC approval / certificate reference"
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Public Notice Required?</label>
          <select
            value={data.publicNoticeRequired || 'Not Confirmed'}
            onChange={(e) => onChange('publicNoticeRequired', e.target.value)}
            disabled={locked}
          >
            {YES_NO_NOT_CONFIRMED.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Public Notice Date</label>
          <input
            type="date"
            value={data.publicNoticeDate || ''}
            onChange={(e) => onChange('publicNoticeDate', e.target.value)}
            disabled={locked}
          />
          {errors.publicNoticeDate && <span className="f03-err-text">{errors.publicNoticeDate}</span>}
        </div>
      </div>

      <div className="f03-field" style={{ marginTop: 14 }}>
        <label>Final Remarks</label>
        <textarea
          rows={2}
          value={data.finalRemarks || ''}
          onChange={(e) => onChange('finalRemarks', e.target.value)}
          placeholder="Completion notes, certificate delivery, or gazette/newspaper details"
          disabled={locked}
        />
      </div>
    </div>
  );
}
