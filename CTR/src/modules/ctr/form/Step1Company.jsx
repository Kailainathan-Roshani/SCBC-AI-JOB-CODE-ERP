import React from 'react';
import { CTR_ENTITY_TYPES, CTR_TAX_YEAR_MONTHS } from '../constants';
import Field from '../components/Field';

export default function Step1Company({ application, errors = {}, onFieldChange, disabled = false }) {
  const company = application?.company || {};

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h3 className="h6 fw-bold text-white mb-1">Company &amp; Corporate Tax Profile</h3>
        <div className="small" style={{ color: '#9fb2cc' }}>
          Enter official corporate registration details as recorded with the Registrar of Companies.
        </div>
      </div>

      <div className="row g-3">
        <div className="col-md-7">
          <Field label="Company / Entity Name" required error={errors['company.name']} htmlFor="ctr-company-name">
            <input
              id="ctr-company-name"
              type="text"
              className="form-control ctr-input"
              placeholder="e.g. Serendib Holdings (Pvt) Ltd"
              value={company.name || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.name', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-5">
          <Field
            label="Company Registration Number"
            required
            error={errors['company.registrationNumber']}
            htmlFor="ctr-company-reg"
          >
            <input
              id="ctr-company-reg"
              type="text"
              className="form-control ctr-input"
              placeholder="e.g. PV 00234567"
              value={company.registrationNumber || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.registrationNumber', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-5">
          <Field
            label="Entity Type"
            required
            error={errors['company.entityType']}
            htmlFor="ctr-entity-type"
            hint="Affects calculated base Corporate Tax registration fee."
          >
            <select
              id="ctr-entity-type"
              className="form-select ctr-select"
              value={company.entityType || 'private_limited'}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.entityType', e.target.value)}
            >
              {CTR_ENTITY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="col-md-3">
          <Field
            label="Date of Incorporation"
            required
            error={errors['company.incorporationDate']}
            htmlFor="ctr-inc-date"
          >
            <input
              id="ctr-inc-date"
              type="date"
              className="form-control ctr-input"
              value={company.incorporationDate || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.incorporationDate', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-4">
          <Field label="Accounting Year End" htmlFor="ctr-year-end">
            <select
              id="ctr-year-end"
              className="form-select ctr-select"
              value={company.accountingYearEnd || CTR_TAX_YEAR_MONTHS[0]}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.accountingYearEnd', e.target.value)}
            >
              {CTR_TAX_YEAR_MONTHS.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="col-md-8">
          <Field
            label="Principal Business Activity"
            required
            error={errors['company.businessNature']}
            htmlFor="ctr-business-nature"
          >
            <input
              id="ctr-business-nature"
              type="text"
              className="form-control ctr-input"
              placeholder="e.g. Software development, import & export, retail trade"
              value={company.businessNature || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.businessNature', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-4">
          <Field label="Tax Commencement Date" htmlFor="ctr-tax-start">
            <input
              id="ctr-tax-start"
              type="date"
              className="form-control ctr-input"
              value={company.taxCommencementDate || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.taxCommencementDate', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-8">
          <Field
            label="Registered Business Address"
            required
            error={errors['company.registeredAddress']}
            htmlFor="ctr-address"
          >
            <textarea
              id="ctr-address"
              rows={2}
              className="form-control ctr-textarea"
              placeholder="Street address, building, city"
              value={company.registeredAddress || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.registeredAddress', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-4">
          <Field label="District" htmlFor="ctr-district">
            <input
              id="ctr-district"
              type="text"
              className="form-control ctr-input"
              placeholder="e.g. Colombo"
              value={company.district || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.district', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-6">
          <Field
            label="Official Company Email"
            required
            error={errors['company.email']}
            htmlFor="ctr-company-email"
          >
            <input
              id="ctr-company-email"
              type="email"
              className="form-control ctr-input"
              placeholder="finance@company.lk"
              value={company.email || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.email', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-6">
          <Field
            label="Company Contact Phone"
            required
            error={errors['company.phone']}
            htmlFor="ctr-company-phone"
          >
            <input
              id="ctr-company-phone"
              type="tel"
              className="form-control ctr-input"
              placeholder="+94 11 234 5678"
              value={company.phone || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.phone', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-6">
          <Field
            label="Authorized Contact Person"
            required
            error={errors['company.contactPersonName']}
            htmlFor="ctr-contact-name"
          >
            <input
              id="ctr-contact-name"
              type="text"
              className="form-control ctr-input"
              placeholder="Full name of primary contact"
              value={company.contactPersonName || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.contactPersonName', e.target.value)}
            />
          </Field>
        </div>

        <div className="col-md-6">
          <Field label="Contact Person Designation" htmlFor="ctr-contact-designation">
            <input
              id="ctr-contact-designation"
              type="text"
              className="form-control ctr-input"
              placeholder="e.g. Company Secretary / Finance Manager"
              value={company.contactPersonDesignation || ''}
              disabled={disabled}
              onChange={(e) => onFieldChange('company.contactPersonDesignation', e.target.value)}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}
