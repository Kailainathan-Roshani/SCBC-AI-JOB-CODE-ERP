import React from 'react';
import { User } from 'lucide-react';
import { IDENTIFICATION_TYPE } from '../../constants/statuses';

export default function Step1DirectorDetails({ form, errors, onChange }) {
  const isPassport = form.identificationType === IDENTIFICATION_TYPE.PASSPORT;

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3">
        <User size={18} className="text-warning" />
        <h3 className="h6 mb-0 fw-bold">Step 1 — Director Personal Details</h3>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-8">
          <label
            htmlFor="directorFullName"
            className="form-label itfd-form-label"
          >
            Director Full Name *
          </label>
          <input
            id="directorFullName"
            type="text"
            className={`form-control itfd-input ${
              errors.directorFullName ? 'is-invalid' : ''
            }`}
            placeholder="Full legal name of the company director"
            value={form.directorFullName}
            onChange={(e) => onChange('directorFullName', e.target.value)}
          />
          {errors.directorFullName && (
            <div className="itfd-field-error">{errors.directorFullName}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label
            htmlFor="identificationType"
            className="form-label itfd-form-label"
          >
            Identification Type *
          </label>
          <select
            id="identificationType"
            className="form-select itfd-select"
            value={form.identificationType}
            onChange={(e) => onChange('identificationType', e.target.value)}
          >
            <option value={IDENTIFICATION_TYPE.NIC}>NIC</option>
            <option value={IDENTIFICATION_TYPE.PASSPORT}>Passport</option>
          </select>
        </div>

        {!isPassport ? (
          <div className="col-12 col-md-6">
            <label htmlFor="nicNumber" className="form-label itfd-form-label">
              NIC Number *
            </label>
            <input
              id="nicNumber"
              type="text"
              className={`form-control itfd-input itfd-mono ${
                errors.nicNumber ? 'is-invalid' : ''
              }`}
              placeholder="e.g., 901234567V or 199012345678"
              value={form.nicNumber}
              onChange={(e) => onChange('nicNumber', e.target.value)}
            />
            <div className="itfd-field-hint">
              Accepted formats: 9 digits followed by V or X, or 12 digits.
            </div>
            {errors.nicNumber && (
              <div className="itfd-field-error">{errors.nicNumber}</div>
            )}
          </div>
        ) : (
          <div className="col-12 col-md-6">
            <label
              htmlFor="passportNumber"
              className="form-label itfd-form-label"
            >
              Passport Number *
            </label>
            <input
              id="passportNumber"
              type="text"
              className={`form-control itfd-input itfd-mono ${
                errors.passportNumber ? 'is-invalid' : ''
              }`}
              placeholder="e.g., N1234567"
              value={form.passportNumber}
              onChange={(e) => onChange('passportNumber', e.target.value)}
            />
            <div className="itfd-field-hint">
              Enter 6–15 alphanumeric passport characters.
            </div>
            {errors.passportNumber && (
              <div className="itfd-field-error">{errors.passportNumber}</div>
            )}
          </div>
        )}

        <div className="col-12 col-md-6">
          <label htmlFor="personalTin" className="form-label itfd-form-label">
            Personal TIN (if issued)
          </label>
          <input
            id="personalTin"
            type="text"
            className={`form-control itfd-input itfd-mono ${
              errors.personalTin ? 'is-invalid' : ''
            }`}
            placeholder="9-digit IRD Personal TIN (optional if not yet issued)"
            value={form.personalTin}
            onChange={(e) => onChange('personalTin', e.target.value)}
          />
          {errors.personalTin && (
            <div className="itfd-field-error">{errors.personalTin}</div>
          )}
        </div>

        <div className="col-12 col-md-6">
          <label
            htmlFor="contactNumber"
            className="form-label itfd-form-label"
          >
            Contact Number *
          </label>
          <input
            id="contactNumber"
            type="tel"
            className={`form-control itfd-input ${
              errors.contactNumber ? 'is-invalid' : ''
            }`}
            placeholder="e.g., +94 77 123 4567"
            value={form.contactNumber}
            onChange={(e) => onChange('contactNumber', e.target.value)}
          />
          {errors.contactNumber && (
            <div className="itfd-field-error">{errors.contactNumber}</div>
          )}
        </div>

        <div className="col-12">
          <label
            htmlFor="residentialAddress"
            className="form-label itfd-form-label"
          >
            Residential Address *
          </label>
          <textarea
            id="residentialAddress"
            rows={3}
            className={`form-control itfd-textarea ${
              errors.residentialAddress ? 'is-invalid' : ''
            }`}
            placeholder="Director's permanent residential address"
            value={form.residentialAddress}
            onChange={(e) => onChange('residentialAddress', e.target.value)}
          />
          {errors.residentialAddress && (
            <div className="itfd-field-error">{errors.residentialAddress}</div>
          )}
        </div>
      </div>
    </div>
  );
}
