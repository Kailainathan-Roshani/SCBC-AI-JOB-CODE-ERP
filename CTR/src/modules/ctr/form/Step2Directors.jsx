import React from 'react';
import { CTR_DIRECTOR_DESIGNATIONS, CTR_PROVISIONAL_FEE_SCHEDULE } from '../constants';
import DynamicList from '../components/DynamicList';
import Field from '../components/Field';
import { formatCurrency } from '../utils/format';

export default function Step2Directors({
  application,
  errors = {},
  onAddDirector,
  onRemoveDirector,
  onDirectorChange,
  disabled = false,
}) {
  const directors = Array.isArray(application?.directors) ? application.directors : [];
  const includedCount = CTR_PROVISIONAL_FEE_SCHEDULE.includedDirectorsCount;
  const extraFee = CTR_PROVISIONAL_FEE_SCHEDULE.extraDirectorFee;

  return (
    <div className="d-flex flex-column gap-3">
      {errors.directors ? (
        <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
          {errors.directors}
        </div>
      ) : null}

      <div className="alert ctr-alert-navy py-2 px-3 small mb-0 d-flex align-items-center gap-2">
        <i className="bi bi-people-fill text-warning" />
        <span>
          Base fee includes up to <strong>{includedCount}</strong> directors. Each additional
          director adds <strong>{formatCurrency(extraFee)}</strong> (configurable provisional rate).
        </span>
      </div>

      <DynamicList
        title={`Board of Directors (${directors.length})`}
        subtitle="Add all current directors and authorized officers listed on Form 1 / Form 20."
        items={directors}
        onAdd={onAddDirector}
        addLabel="Add Director"
        disabled={disabled}
        minItems={1}
        renderItem={(director, idx, canRemove) => (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-2 border-bottom border-secondary border-opacity-25">
              <div className="fw-bold" style={{ color: 'var(--ctr-gold-bright)' }}>
                Director #{idx + 1}
              </div>
              {canRemove ? (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => onRemoveDirector(idx)}
                  aria-label={`Remove Director #${idx + 1}`}
                >
                  <i className="bi bi-trash me-1" />
                  Remove
                </button>
              ) : null}
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <Field
                  label="Full Name"
                  required
                  error={errors[`directors.${idx}.fullName`]}
                  htmlFor={`ctr-dir-${idx}-name`}
                >
                  <input
                    id={`ctr-dir-${idx}-name`}
                    type="text"
                    className="form-control ctr-input"
                    placeholder="Full legal name"
                    value={director.fullName || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'fullName', e.target.value)}
                  />
                </Field>
              </div>

              <div className="col-md-3">
                <Field
                  label="NIC / Passport No."
                  required
                  error={errors[`directors.${idx}.nicOrPassport`]}
                  htmlFor={`ctr-dir-${idx}-id`}
                >
                  <input
                    id={`ctr-dir-${idx}-id`}
                    type="text"
                    className="form-control ctr-input"
                    placeholder="e.g. 199012345678"
                    value={director.nicOrPassport || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'nicOrPassport', e.target.value)}
                  />
                </Field>
              </div>

              <div className="col-md-3">
                <Field
                  label="Designation"
                  required
                  error={errors[`directors.${idx}.designation`]}
                  htmlFor={`ctr-dir-${idx}-designation`}
                >
                  <select
                    id={`ctr-dir-${idx}-designation`}
                    className="form-select ctr-select"
                    value={director.designation || 'Director'}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'designation', e.target.value)}
                  >
                    {CTR_DIRECTOR_DESIGNATIONS.map((roleLabel) => (
                      <option key={roleLabel} value={roleLabel}>
                        {roleLabel}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="col-md-4">
                <Field
                  label="Individual TIN (if available)"
                  htmlFor={`ctr-dir-${idx}-tin`}
                >
                  <input
                    id={`ctr-dir-${idx}-tin`}
                    type="text"
                    className="form-control ctr-input"
                    placeholder="Optional"
                    value={director.individualTin || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'individualTin', e.target.value)}
                  />
                </Field>
              </div>

              <div className="col-md-4">
                <Field
                  label="Contact Phone"
                  error={errors[`directors.${idx}.phone`]}
                  htmlFor={`ctr-dir-${idx}-phone`}
                >
                  <input
                    id={`ctr-dir-${idx}-phone`}
                    type="tel"
                    className="form-control ctr-input"
                    placeholder="+94 77 123 4567"
                    value={director.phone || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'phone', e.target.value)}
                  />
                </Field>
              </div>

              <div className="col-md-4">
                <Field
                  label="Email Address"
                  error={errors[`directors.${idx}.email`]}
                  htmlFor={`ctr-dir-${idx}-email`}
                >
                  <input
                    id={`ctr-dir-${idx}-email`}
                    type="email"
                    className="form-control ctr-input"
                    placeholder="director@company.lk"
                    value={director.email || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'email', e.target.value)}
                  />
                </Field>
              </div>

              <div className="col-12">
                <Field
                  label="Residential Address"
                  htmlFor={`ctr-dir-${idx}-address`}
                >
                  <input
                    id={`ctr-dir-${idx}-address`}
                    type="text"
                    className="form-control ctr-input"
                    placeholder="Current residential address"
                    value={director.residentialAddress || ''}
                    disabled={disabled}
                    onChange={(e) => onDirectorChange(idx, 'residentialAddress', e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </div>
        )}
      />
    </div>
  );
}
