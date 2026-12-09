import TaxBreakdownCard from '../components/TaxBreakdownCard.jsx';

export default function Step5TaxCalculation({
  form,
  calc,
  errors = {},
  locked,
  onChange,
}) {
  return (
    <div>
      <div className="itfp-card">
        <h3 style={{ marginTop: 0, fontSize: 16 }}>Step 5 – APIT & Tax Credits</h3>
        <div className="itfp-form-grid">
          <div className="itfp-field">
            <label>APIT Deducted by Employer(s) (LKR — Manual from T10)</label>
            <input
              inputMode="decimal"
              value={form.apit}
              onChange={(e) => onChange('apit', e.target.value)}
              placeholder="0.00"
              disabled={locked}
            />
            {errors.apit && <span className="itfp-err-text">{errors.apit}</span>}
          </div>

          <div className="itfp-field">
            <label>Other Eligible Tax Credits / Self-Assessment Payments (LKR)</label>
            <input
              inputMode="decimal"
              value={form.credits}
              onChange={(e) => onChange('credits', e.target.value)}
              placeholder="0.00"
              disabled={locked}
            />
            {errors.credits && <span className="itfp-err-text">{errors.credits}</span>}
          </div>
        </div>
      </div>

      <TaxBreakdownCard calc={calc} assessmentYear={form.assessmentYear} />
    </div>
  );
}
