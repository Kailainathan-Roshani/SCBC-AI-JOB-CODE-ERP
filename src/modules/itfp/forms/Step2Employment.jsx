import { Building2, Plus, Trash2 } from 'lucide-react';
import { EMPLOYMENT_PERIODS } from '../constants/itfpConstants.js';

export default function Step2Employment({
  employers = [],
  errors = {},
  locked,
  onAddEmployer,
  onRemoveEmployer,
  onChangeEmployer,
}) {
  return (
    <div className="itfp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16 }}>Step 2 – Employment Details</h3>
          <div style={{ fontSize: 12, color: '#94A3B8' }}>
            Add multiple employers if the customer changed jobs or held concurrent employment during the Assessment Year.
          </div>
        </div>
        {!locked && (
          <button type="button" className="itfp-btn itfp-btn-emerald" onClick={onAddEmployer}>
            <Plus size={15} /> Add Employer
          </button>
        )}
      </div>

      {errors.employers && <div className="itfp-alert itfp-alert-err">{errors.employers}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {employers.map((emp, idx) => (
          <div key={emp.id || idx} className="itfp-card-sub">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} color="#22D3EE" />
                <strong style={{ fontSize: 14 }}>
                  Employer #{idx + 1}{emp.employerName ? ` — ${emp.employerName}` : ''}
                </strong>
              </div>
              {!locked && employers.length > 1 && (
                <button
                  type="button"
                  className="itfp-btn itfp-btn-danger"
                  style={{ padding: '5px 10px' }}
                  onClick={() => onRemoveEmployer(idx)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>

            <div className="itfp-form-grid">
              <div className="itfp-field">
                <label>Employer Name<span className="req">*</span></label>
                <input
                  value={emp.employerName}
                  onChange={(e) => onChangeEmployer(idx, 'employerName', e.target.value)}
                  placeholder="Registered employer name"
                  disabled={locked}
                />
                {errors[`employers.${idx}.employerName`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.employerName`]}</span>
                )}
              </div>

              <div className="itfp-field">
                <label>Employer TIN</label>
                <input
                  value={emp.employerTIN}
                  onChange={(e) => onChangeEmployer(idx, 'employerTIN', e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="9-digit Employer TIN"
                  disabled={locked}
                />
                {errors[`employers.${idx}.employerTIN`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.employerTIN`]}</span>
                )}
              </div>

              <div className="itfp-field">
                <label>Designation / Job Position</label>
                <input
                  value={emp.designation}
                  onChange={(e) => onChangeEmployer(idx, 'designation', e.target.value)}
                  placeholder="e.g., Senior Accountant"
                  disabled={locked}
                />
              </div>

              <div className="itfp-field">
                <label>Employment Period</label>
                <select
                  value={emp.employmentPeriod}
                  onChange={(e) => onChangeEmployer(idx, 'employmentPeriod', e.target.value)}
                  disabled={locked}
                >
                  {EMPLOYMENT_PERIODS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {errors[`employers.${idx}.employmentPeriod`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.employmentPeriod`]}</span>
                )}
              </div>

              <div className="itfp-field">
                <label>Employment Start Date</label>
                <input
                  type="date"
                  value={emp.startDate}
                  onChange={(e) => onChangeEmployer(idx, 'startDate', e.target.value)}
                  disabled={locked}
                />
              </div>

              <div className="itfp-field">
                <label>Employment End Date</label>
                <input
                  type="date"
                  value={emp.endDate}
                  onChange={(e) => onChangeEmployer(idx, 'endDate', e.target.value)}
                  disabled={locked}
                />
                {errors[`employers.${idx}.endDate`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.endDate`]}</span>
                )}
              </div>

              <div className="itfp-field">
                <label>EPF Number</label>
                <input
                  value={emp.epfNumber}
                  onChange={(e) => onChangeEmployer(idx, 'epfNumber', e.target.value)}
                  placeholder="Member EPF No."
                  disabled={locked}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
