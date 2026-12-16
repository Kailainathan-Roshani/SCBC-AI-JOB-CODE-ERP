import React from 'react';
import { Briefcase, Calculator } from 'lucide-react';
import {
  CATEGORY_CONFIG,
  CATEGORY_LIST,
  TAXPAYER_CATEGORIES,
} from '../../constants/categories';

export default function Step2TaxpayerCategoryIncome({
  formData,
  errors = {},
  onChange,
}) {
  const selectedCategory = formData.taxpayerCategory;
  const income = formData.incomeDetails || {};

  const selectCategory = (category) => {
    onChange({
      ...formData,
      taxpayerCategory: category,
    });
  };

  const updateIncome = (field, value) => {
    onChange({
      ...formData,
      incomeDetails: {
        ...income,
        [field]: value,
      },
    });
  };

  const autoFillAnnualPension = () => {
    const monthly = Number(income.monthlyPensionAmount);
    if (!Number.isNaN(monthly) && monthly > 0) {
      updateIncome('annualPensionAmount', String(monthly * 12));
    }
  };

  const categoryMeta = selectedCategory ? CATEGORY_CONFIG[selectedCategory] : null;

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <Briefcase size={18} className="text-scbc-gold" />
          <h2 className="h6 mb-0 fw-bold">
            Step 2 — Taxpayer Category &amp; Income Details
          </h2>
        </div>
        <span className="small text-scbc-muted">
          Select one of the four ITFC categories
        </span>
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3 mb-4">
          {CATEGORY_LIST.map((category) => {
            const cfg = CATEGORY_CONFIG[category];
            const isSelected = selectedCategory === category;

            return (
              <div key={category} className="col-sm-6 col-xl-3">
                <button
                  type="button"
                  onClick={() => selectCategory(category)}
                  className={`scbc-category-card w-100 ${
                    isSelected ? 'selected' : ''
                  }`}
                >
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span
                      className="fw-bold"
                      style={{ color: isSelected ? '#EAB308' : '#F8FAFC' }}
                    >
                      {cfg.label}
                    </span>
                    <span
                      className="rounded-circle d-inline-block"
                      style={{
                        width: '10px',
                        height: '10px',
                        backgroundColor: cfg.color,
                      }}
                    />
                  </div>
                  <div className="small text-scbc-muted">{cfg.description}</div>
                </button>
              </div>
            );
          })}
        </div>

        {errors.taxpayerCategory && (
          <div className="scbc-notice scbc-notice-danger mb-3" role="alert">
            {errors.taxpayerCategory}
          </div>
        )}

        {selectedCategory && categoryMeta && (
          <div className="scbc-panel-secondary p-3 p-md-4">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom border-secondary">
              <div>
                <h3 className="h6 fw-bold mb-0 text-scbc-gold">
                  {categoryMeta.label} — Income Declaration Fields
                </h3>
                <div className="small text-scbc-muted">
                  {categoryMeta.description}
                </div>
              </div>
              {selectedCategory === TAXPAYER_CATEGORIES.PENSIONER && (
                <button
                  type="button"
                  className="btn btn-sm btn-scbc-cyan d-inline-flex align-items-center gap-1"
                  onClick={autoFillAnnualPension}
                >
                  <Calculator size={14} />
                  <span>Calculate Annual (×12)</span>
                </button>
              )}
            </div>

            <div className="row g-3">
              {categoryMeta.fields.map((field) => {
                const fieldValue = income[field.name];
                const fieldError = errors[field.name];

                if (field.type === 'checkbox') {
                  return (
                    <div key={field.name} className="col-12">
                      <div className="form-check p-3 rounded border border-secondary bg-dark">
                        <input
                          id={`income-${field.name}`}
                          type="checkbox"
                          className={`form-check-input ms-0 me-2 ${
                            fieldError ? 'is-invalid' : ''
                          }`}
                          checked={Boolean(fieldValue)}
                          onChange={(e) =>
                            updateIncome(field.name, e.target.checked)
                          }
                        />
                        <label
                          className="form-check-label fw-semibold"
                          htmlFor={`income-${field.name}`}
                        >
                          {field.label} <span className="text-danger">*</span>
                        </label>
                        {field.helpText && (
                          <div className="small text-scbc-muted mt-1">
                            {field.helpText}
                          </div>
                        )}
                        {fieldError && (
                          <div className="text-danger small mt-1">
                            {fieldError}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                if (field.type === 'textarea') {
                  return (
                    <div key={field.name} className="col-12">
                      <label
                        className="form-label"
                        htmlFor={`income-${field.name}`}
                      >
                        {field.label}{' '}
                        {field.required && <span className="text-danger">*</span>}
                      </label>
                      <textarea
                        id={`income-${field.name}`}
                        rows="3"
                        className={`form-control ${
                          fieldError ? 'is-invalid' : ''
                        }`}
                        placeholder={field.placeholder}
                        value={fieldValue ?? ''}
                        onChange={(e) =>
                          updateIncome(field.name, e.target.value)
                        }
                      />
                      {field.helpText && (
                        <div className="form-text text-scbc-muted">
                          {field.helpText}
                        </div>
                      )}
                      {fieldError && (
                        <div className="invalid-feedback">{fieldError}</div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={field.name} className="col-md-6">
                    <label
                      className="form-label"
                      htmlFor={`income-${field.name}`}
                    >
                      {field.label}{' '}
                      {field.required && <span className="text-danger">*</span>}
                    </label>
                    <input
                      id={`income-${field.name}`}
                      type="number"
                      min="0"
                      step="0.01"
                      className={`form-control font-mono ${
                        fieldError ? 'is-invalid' : ''
                      }`}
                      placeholder={field.placeholder}
                      value={fieldValue ?? ''}
                      onChange={(e) => updateIncome(field.name, e.target.value)}
                    />
                    {field.helpText && (
                      <div className="form-text text-scbc-muted">
                        {field.helpText}
                      </div>
                    )}
                    {fieldError && (
                      <div className="invalid-feedback">{fieldError}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
