import React from 'react';
import { Banknote, Info } from 'lucide-react';
import { ASSESSMENT_YEAR_OPTIONS } from '../../constants/statuses';
import { formatLkr } from '../../utils/formatters';
import { calculateIncomeTotals } from '../../utils/formModel';

export default function Step3IncomeDetails({ form, errors, onChange }) {
  const { totalDeclaredIncome } = calculateIncomeTotals(form);

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3">
        <Banknote size={18} className="text-warning" />
        <h3 className="h6 mb-0 fw-bold">Step 3 — Director Income Details</h3>
      </div>

      <div className="itfd-notice itfd-notice-cyan mb-3">
        <Info size={16} className="flex-shrink-0 mt-1" />
        <div className="small">
          Enter all income amounts in Sri Lankan Rupees (LKR). Only simple
          arithmetic income totals are displayed; statutory tax calculations are
          not auto-applied without verified SOP tax schedules.
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-4">
          <label
            htmlFor="assessmentYear"
            className="form-label itfd-form-label"
          >
            Assessment Year *
          </label>
          <select
            id="assessmentYear"
            className={`form-select itfd-select ${
              errors.assessmentYear ? 'is-invalid' : ''
            }`}
            value={form.assessmentYear}
            onChange={(e) => onChange('assessmentYear', e.target.value)}
          >
            <option value="">Select Assessment Year...</option>
            {ASSESSMENT_YEAR_OPTIONS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          {errors.assessmentYear && (
            <div className="itfd-field-error">{errors.assessmentYear}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label htmlFor="directorFees" className="form-label itfd-form-label">
            Director Fees (LKR)
          </label>
          <input
            id="directorFees"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.directorFees ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.directorFees}
            onChange={(e) => onChange('directorFees', e.target.value)}
          />
          {errors.directorFees && (
            <div className="itfd-field-error">{errors.directorFees}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label
            htmlFor="salaryFromCompany"
            className="form-label itfd-form-label"
          >
            Salary from Company (LKR)
          </label>
          <input
            id="salaryFromCompany"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.salaryFromCompany ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.salaryFromCompany}
            onChange={(e) => onChange('salaryFromCompany', e.target.value)}
          />
          {errors.salaryFromCompany && (
            <div className="itfd-field-error">{errors.salaryFromCompany}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label
            htmlFor="dividendIncome"
            className="form-label itfd-form-label"
          >
            Dividend Income (LKR)
          </label>
          <input
            id="dividendIncome"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.dividendIncome ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.dividendIncome}
            onChange={(e) => onChange('dividendIncome', e.target.value)}
          />
          {errors.dividendIncome && (
            <div className="itfd-field-error">{errors.dividendIncome}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label
            htmlFor="otherPersonalIncome"
            className="form-label itfd-form-label"
          >
            Other Personal Income (LKR)
          </label>
          <input
            id="otherPersonalIncome"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.otherPersonalIncome ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.otherPersonalIncome}
            onChange={(e) => onChange('otherPersonalIncome', e.target.value)}
          />
          {errors.otherPersonalIncome && (
            <div className="itfd-field-error">{errors.otherPersonalIncome}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <div className="itfd-panel p-3 h-100 d-flex flex-column justify-content-center">
            <div className="itfd-text-secondary small">
              Total Declared Income (Arithmetic Sum)
            </div>
            <div className="h5 mb-0 fw-bold text-warning mt-1">
              {formatLkr(totalDeclaredIncome)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
