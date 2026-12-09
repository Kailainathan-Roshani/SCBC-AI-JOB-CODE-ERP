import { AlertTriangle, ExternalLink } from 'lucide-react';
import { COMPANY_TYPES } from '../utils/f03Constants.js';

export default function F03CompanyForm({
  data = {},
  staffList = [],
  errors = {},
  locked = false,
  duplicateApp = null,
  createdDateDisplay = '',
  onChange,
  onOpenDuplicate,
}) {
  return (
    <div className="f03-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Section A – Existing Company Details</h3>

      {duplicateApp && (
        <div className="f03-alert f03-alert-warn">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Duplicate Registration Number Detected:</strong> An active F03 application (
            <b>{duplicateApp.applicationId || duplicateApp.id}</b> — {duplicateApp.companyDetails?.companyName}) already
            exists for this registration number.
          </div>
          <button
            type="button"
            className="f03-btn f03-btn-gold"
            onClick={() => onOpenDuplicate?.(duplicateApp.id)}
          >
            <ExternalLink size={14} /> Open Existing
          </button>
        </div>
      )}

      <div className="f03-form-grid">
        <div className="f03-field">
          <label>Existing Company Name<span className="req">*</span></label>
          <input
            value={data.companyName || ''}
            onChange={(e) => onChange('companyName', e.target.value)}
            placeholder="Current registered company name"
            disabled={locked}
          />
          {errors.companyName && <span className="f03-err-text">{errors.companyName}</span>}
        </div>

        <div className="f03-field">
          <label>Company Registration Number<span className="req">*</span></label>
          <input
            value={data.registrationNumber || ''}
            onChange={(e) => onChange('registrationNumber', e.target.value.toUpperCase())}
            placeholder="e.g., PV 00123456"
            disabled={locked}
          />
          {errors.registrationNumber && <span className="f03-err-text">{errors.registrationNumber}</span>}
        </div>

        <div className="f03-field">
          <label>Date of Incorporation</label>
          <input
            type="date"
            value={data.dateOfIncorporation || ''}
            onChange={(e) => onChange('dateOfIncorporation', e.target.value)}
            disabled={locked}
          />
          {errors.dateOfIncorporation && <span className="f03-err-text">{errors.dateOfIncorporation}</span>}
        </div>

        <div className="f03-field">
          <label>Company Type</label>
          <select
            value={data.companyType || COMPANY_TYPES[0]}
            onChange={(e) => onChange('companyType', e.target.value)}
            disabled={locked}
          >
            {COMPANY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="f03-field">
          <label>Company Secretary Name</label>
          <input
            value={data.secretaryName || ''}
            onChange={(e) => onChange('secretaryName', e.target.value)}
            placeholder="Secretary / Firm name"
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Secretary Registration Number (If Applicable)</label>
          <input
            value={data.secretaryRegNumber || ''}
            onChange={(e) => onChange('secretaryRegNumber', e.target.value)}
            placeholder="Secretary reg. no."
            disabled={locked}
          />
        </div>

        <div className="f03-field">
          <label>Secretary Contact Number</label>
          <input
            type="tel"
            value={data.secretaryContactNumber || ''}
            onChange={(e) => onChange('secretaryContactNumber', e.target.value)}
            placeholder="+94 7X XXX XXXX"
            disabled={locked}
          />
          {errors.secretaryContactNumber && <span className="f03-err-text">{errors.secretaryContactNumber}</span>}
        </div>

        <div className="f03-field">
          <label>Secretary Email Address</label>
          <input
            type="email"
            value={data.secretaryEmail || ''}
            onChange={(e) => onChange('secretaryEmail', e.target.value)}
            placeholder="secretary@company.lk"
            disabled={locked}
          />
          {errors.secretaryEmail && <span className="f03-err-text">{errors.secretaryEmail}</span>}
        </div>

        <div className="f03-field">
          <label>Assigned Staff Member</label>
          {staffList.length > 0 ? (
            <select
              value={data.assignedStaff || ''}
              onChange={(e) => onChange('assignedStaff', e.target.value)}
              disabled={locked}
            >
              <option value="">Select staff member...</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.name}>{s.name} ({s.role})</option>
              ))}
              {data.assignedStaff && !staffList.some((s) => s.name === data.assignedStaff) && (
                <option value={data.assignedStaff}>{data.assignedStaff}</option>
              )}
            </select>
          ) : (
            <input
              value={data.assignedStaff || ''}
              onChange={(e) => onChange('assignedStaff', e.target.value)}
              placeholder="Assigned staff name"
              disabled={locked}
            />
          )}
        </div>

        <div className="f03-field">
          <label>Application Created Date</label>
          <input value={createdDateDisplay || 'Created on first save'} disabled />
        </div>
      </div>

      <div className="f03-field" style={{ marginTop: 14 }}>
        <label>Registered Office Address</label>
        <textarea
          rows={2}
          value={data.registeredOfficeAddress || ''}
          onChange={(e) => onChange('registeredOfficeAddress', e.target.value)}
          placeholder="Registered office street address"
          disabled={locked}
        />
        {errors.registeredOfficeAddress && <span className="f03-err-text">{errors.registeredOfficeAddress}</span>}
      </div>
    </div>
  );
}
