import {
  PRIOR_APPROVAL_REQUIRED_OPTIONS,
  PRIOR_APPROVAL_STATUSES,
} from '../utils/f03Constants.js';

export default function F03PriorApprovalForm({
  data = {},
  proposedNames = {},
  errors = {},
  locked = false,
  onChange,
}) {
  const choices = [
    proposedNames.proposedName1,
    proposedNames.proposedName2,
    proposedNames.proposedName3,
  ].filter(Boolean);

  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>ROC Prior Approval Details</h3>
      <p style={{ marginTop: 0, fontSize: 12, color: '#94A3B8' }}>
        Staff must manually confirm prior approval status and reference details before marking received. Upload the approval letter in Documents under &quot;Prior ROC Approval&quot;.
      </p>

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Prior ROC Approval Required?</label>
          <select
            value={data.priorApprovalRequired || 'Not Confirmed'}
            onChange={(e) => onChange('priorApprovalRequired', e.target.value)}
            disabled={locked}
          >
            {PRIOR_APPROVAL_REQUIRED_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Prior Approval Status</label>
          <select
            value={data.priorApprovalStatus || PRIOR_APPROVAL_STATUSES[0]}
            onChange={(e) => onChange('priorApprovalStatus', e.target.value)}
            disabled={locked}
          >
            {PRIOR_APPROVAL_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          {errors.priorApprovalStatus && <span className="f03-err-text">{errors.priorApprovalStatus}</span>}
        </div>

        <div className="f03-field">
          <label>Prior Approval Reference Number</label>
          <input
            value={data.priorApprovalRefNumber || ''}
            onChange={(e) => onChange('priorApprovalRefNumber', e.target.value)}
            placeholder="ROC name reservation / approval ref."
            disabled={locked}
          />
          {errors.priorApprovalRefNumber && <span className="f03-err-text">{errors.priorApprovalRefNumber}</span>}
        </div>

        <div className="f03-field">
          <label>Prior Approval Date</label>
          <input
            type="date"
            value={data.priorApprovalDate || ''}
            onChange={(e) => onChange('priorApprovalDate', e.target.value)}
            disabled={locked}
          />
          {errors.priorApprovalDate && <span className="f03-err-text">{errors.priorApprovalDate}</span>}
        </div>

        <div className="f03-field">
          <label>Approved Proposed Company Name</label>
          {choices.length > 0 ? (
            <select
              value={data.approvedProposedName || ''}
              onChange={(e) => onChange('approvedProposedName', e.target.value)}
              disabled={locked}
            >
              <option value="">Select approved proposed name...</option>
              {choices.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
              {data.approvedProposedName && !choices.includes(data.approvedProposedName) && (
                <option value={data.approvedProposedName}>{data.approvedProposedName}</option>
              )}
            </select>
          ) : (
            <input
              value={data.approvedProposedName || ''}
              onChange={(e) => onChange('approvedProposedName', e.target.value)}
              placeholder="Approved proposed name"
              disabled={locked}
            />
          )}
          {errors.approvedProposedName && <span className="f03-err-text">{errors.approvedProposedName}</span>}
        </div>
      </div>

      <div className="f03-field" style={{ marginTop: 14 }}>
        <label>Prior Approval Remarks</label>
        <textarea
          rows={2}
          value={data.remarks || ''}
          onChange={(e) => onChange('remarks', e.target.value)}
          placeholder="Notes on ROC prior name approval"
          disabled={locked}
        />
      </div>
    </div>
  );
}
