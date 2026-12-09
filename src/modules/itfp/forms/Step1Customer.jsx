import { AlertTriangle, ExternalLink } from 'lucide-react';
import { ASSESSMENT_YEARS, MARITAL_STATUSES } from '../constants/itfpConstants.js';

export default function Step1Customer({
  form,
  errors,
  locked,
  duplicateFiling,
  onChange,
  onOpenDuplicate,
}) {
  return (
    <div className="itfp-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Step 1 – Customer Basic Details</h3>

      {duplicateFiling && (
        <div className="itfp-alert itfp-alert-warn">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Duplicate Entry – An ITFP filing already exists for this TIN and Assessment Year.</strong>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              Existing record: {duplicateFiling.fullName} ({duplicateFiling.status})
            </div>
          </div>
          <button
            type="button"
            className="itfp-btn itfp-btn-gold"
            onClick={() => onOpenDuplicate(duplicateFiling.id)}
          >
            <ExternalLink size={14} /> Open Existing Filing
          </button>
        </div>
      )}

      <div className="itfp-form-grid">
        <div className="itfp-field">
          <label>Full Name<span className="req">*</span></label>
          <input
            value={form.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="e.g., Nimal Perera"
            disabled={locked}
          />
          {errors.fullName && <span className="itfp-err-text">{errors.fullName}</span>}
        </div>

        <div className="itfp-field">
          <label>NIC Number<span className="req">*</span></label>
          <input
            value={form.nic}
            onChange={(e) => onChange('nic', e.target.value.toUpperCase())}
            placeholder="9 digits + V/X or 12 digits"
            disabled={locked}
          />
          {errors.nic && <span className="itfp-err-text">{errors.nic}</span>}
        </div>

        <div className="itfp-field">
          <label>TIN Number<span className="req">*</span></label>
          <input
            value={form.tin}
            onChange={(e) => onChange('tin', e.target.value.replace(/\D/g, '').slice(0, 12))}
            placeholder="9-digit Sri Lankan TIN"
            disabled={locked || Boolean(form._persisted)}
          />
          {errors.tin && <span className="itfp-err-text">{errors.tin}</span>}
        </div>

        <div className="itfp-field">
          <label>Assessment Year<span className="req">*</span></label>
          <select
            value={form.assessmentYear}
            onChange={(e) => onChange('assessmentYear', e.target.value)}
            disabled={locked || Boolean(form._persisted)}
          >
            {ASSESSMENT_YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          {errors.assessmentYear && <span className="itfp-err-text">{errors.assessmentYear}</span>}
        </div>

        <div className="itfp-field">
          <label>Phone Number</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            placeholder="+94 7X XXX XXXX"
            disabled={locked}
          />
          {errors.phone && <span className="itfp-err-text">{errors.phone}</span>}
        </div>

        <div className="itfp-field">
          <label>Email Address</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="taxpayer@example.com"
            disabled={locked}
          />
          {errors.email && <span className="itfp-err-text">{errors.email}</span>}
        </div>

        <div className="itfp-field">
          <label>Marital Status</label>
          <select
            value={form.maritalStatus}
            onChange={(e) => onChange('maritalStatus', e.target.value)}
            disabled={locked}
          >
            {MARITAL_STATUSES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="itfp-field" style={{ marginTop: 14 }}>
        <label>Permanent Address</label>
        <textarea
          rows={2}
          value={form.address}
          onChange={(e) => onChange('address', e.target.value)}
          placeholder="Permanent residential address"
          disabled={locked}
        />
      </div>
    </div>
  );
}
