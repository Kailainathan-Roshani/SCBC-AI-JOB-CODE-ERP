import { formatLKR } from '../utils/formatters.js';
import { sumEmployerIncome } from '../utils/validation.js';

const INCOME_FIELDS = [
  { key: 'basic', label: 'Annual Basic Salary (LKR)' },
  { key: 'transport', label: 'Transport Allowance (LKR)' },
  { key: 'attendance', label: 'Attendance Allowance (LKR)' },
  { key: 'otherAllow', label: 'Other Allowances (LKR)' },
  { key: 'bonus', label: 'Bonus (LKR)' },
  { key: 'incentives', label: 'Incentives (LKR)' },
  { key: 'otherIncome', label: 'Other Employment Income (LKR)' },
];

export default function Step3Income({
  employers = [],
  totalGross = 0,
  errors = {},
  locked,
  onChangeEmployer,
}) {
  return (
    <div className="itfp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16 }}>Step 3 – Annual Employment Income Details</h3>
          <div style={{ fontSize: 12, color: '#94A3B8' }}>
            Enter annual LKR amounts per employer. Total Gross Employment Income updates automatically.
          </div>
        </div>
        <div className="itfp-card-sub" style={{ padding: '8px 14px' }}>
          <span style={{ fontSize: 11, color: '#94A3B8', display: 'block' }}>Combined Gross Employment Income</span>
          <strong style={{ fontSize: 17, color: '#EAB308' }}>{formatLKR(totalGross)}</strong>
        </div>
      </div>

      {errors.income && <div className="itfp-alert itfp-alert-err">{errors.income}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {employers.map((emp, idx) => {
          const empGross = sumEmployerIncome(emp);
          return (
            <div key={emp.id || idx} className="itfp-card-sub">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>
                  Employer #{idx + 1}: {emp.employerName || 'Unnamed Employer'}
                </strong>
                <span style={{ fontSize: 13, color: '#10B981', fontWeight: 700 }}>
                  Subtotal: {formatLKR(empGross)}
                </span>
              </div>

              <div className="itfp-form-grid">
                {INCOME_FIELDS.map((f) => (
                  <div className="itfp-field" key={f.key}>
                    <label>{f.label}</label>
                    <input
                      inputMode="decimal"
                      value={emp[f.key]}
                      onChange={(e) => onChangeEmployer(idx, f.key, e.target.value)}
                      placeholder="0.00"
                      disabled={locked}
                    />
                    {errors[`employers.${idx}.${f.key}`] && (
                      <span className="itfp-err-text">{errors[`employers.${idx}.${f.key}`]}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
