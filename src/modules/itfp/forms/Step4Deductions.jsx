import { Info } from 'lucide-react';
import { formatLKR } from '../utils/formatters.js';

export default function Step4Deductions({
  form,
  employers = [],
  calc,
  errors = {},
  locked,
  onChange,
  onChangeEmployer,
}) {
  return (
    <div className="itfp-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Step 4 – EPF, ETF, Qualifying Deductions & Other Income</h3>

      <div className="itfp-alert itfp-alert-info">
        <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 12 }}>
          Employee EPF and Employer ETF are recorded separately for statutory completeness.
          Only deductions permitted by the verified Assessment Year tax rules are deducted from Assessable Income.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
        {employers.map((emp, idx) => (
          <div key={emp.id || idx} className="itfp-card-sub">
            <strong style={{ display: 'block', fontSize: 13, marginBottom: 10 }}>
              Employer #{idx + 1}: {emp.employerName || 'Unnamed Employer'}
            </strong>
            <div className="itfp-form-grid">
              <div className="itfp-field">
                <label>Employee EPF Contribution (LKR)</label>
                <input
                  inputMode="decimal"
                  value={emp.employeeEPF}
                  onChange={(e) => onChangeEmployer(idx, 'employeeEPF', e.target.value)}
                  placeholder="0.00"
                  disabled={locked}
                />
                {errors[`employers.${idx}.employeeEPF`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.employeeEPF`]}</span>
                )}
              </div>

              <div className="itfp-field">
                <label>Employer ETF Contribution (LKR — Separate Record)</label>
                <input
                  inputMode="decimal"
                  value={emp.employerETF}
                  onChange={(e) => onChangeEmployer(idx, 'employerETF', e.target.value)}
                  placeholder="0.00"
                  disabled={locked}
                />
                {errors[`employers.${idx}.employerETF`] && (
                  <span className="itfp-err-text">{errors[`employers.${idx}.employerETF`]}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="itfp-form-grid">
        <div className="itfp-field">
          <label>Other Qualifying Deductions / Reliefs (LKR)</label>
          <input
            inputMode="decimal"
            value={form.otherDeductions}
            onChange={(e) => onChange('otherDeductions', e.target.value)}
            placeholder="0.00"
            disabled={locked}
          />
          {errors.otherDeductions && <span className="itfp-err-text">{errors.otherDeductions}</span>}
        </div>

        <div className="itfp-field">
          <label>Other Assessable Income (LKR)</label>
          <input
            inputMode="decimal"
            value={form.otherAssessable}
            onChange={(e) => onChange('otherAssessable', e.target.value)}
            placeholder="0.00"
            disabled={locked}
          />
          {errors.otherAssessable && <span className="itfp-err-text">{errors.otherAssessable}</span>}
        </div>
      </div>

      <div className="itfp-card-sub" style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 18 }}>
        <div>
          <span style={{ fontSize: 12, color: '#94A3B8', display: 'block' }}>Total Employee EPF Recorded</span>
          <strong>{formatLKR(calc.employeeEPF)}</strong>
        </div>
        <div>
          <span style={{ fontSize: 12, color: '#94A3B8', display: 'block' }}>Total Employer ETF Recorded</span>
          <strong>{formatLKR(calc.employerETF)}</strong>
        </div>
        <div>
          <span style={{ fontSize: 12, color: '#94A3B8', display: 'block' }}>Qualifying Deductions Applied</span>
          <strong style={{ color: '#22D3EE' }}>{formatLKR(calc.deductions)}</strong>
        </div>
        <div>
          <span style={{ fontSize: 12, color: '#94A3B8', display: 'block' }}>Personal Relief Applied</span>
          <strong style={{ color: '#10B981' }}>{formatLKR(calc.personalRelief)}</strong>
        </div>
      </div>
    </div>
  );
}
