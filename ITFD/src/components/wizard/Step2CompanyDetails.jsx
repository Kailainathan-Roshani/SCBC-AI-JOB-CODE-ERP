import React from 'react';
import { Building2, Info } from 'lucide-react';

export default function Step2CompanyDetails({ form, errors, onChange }) {
  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3">
        <Building2 size={18} className="text-warning" />
        <h3 className="h6 mb-0 fw-bold">Step 2 — Linked Company Details</h3>
      </div>

      <div className="itfd-notice itfd-notice-cyan mb-3">
        <Info size={16} className="flex-shrink-0 mt-1" />
        <div className="small">
          A director may serve on multiple companies. Duplicate protection checks
          the combination of <strong>NIC/Passport + PV Registration Number + Assessment Year</strong>,
          allowing separate filings for different companies.
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-7">
          <label htmlFor="companyName" className="form-label itfd-form-label">
            Company Name *
          </label>
          <input
            id="companyName"
            type="text"
            className={`form-control itfd-input ${
              errors.companyName ? 'is-invalid' : ''
            }`}
            placeholder="Registered company name"
            value={form.companyName}
            onChange={(e) => onChange('companyName', e.target.value)}
          />
          {errors.companyName && (
            <div className="itfd-field-error">{errors.companyName}</div>
          )}
        </div>

        <div className="col-12 col-md-5">
          <label
            htmlFor="pvRegistrationNumber"
            className="form-label itfd-form-label"
          >
            PV Registration Number *
          </label>
          <input
            id="pvRegistrationNumber"
            type="text"
            className={`form-control itfd-input itfd-mono ${
              errors.pvRegistrationNumber ? 'is-invalid' : ''
            }`}
            placeholder="e.g., PV 0012345"
            value={form.pvRegistrationNumber}
            onChange={(e) => onChange('pvRegistrationNumber', e.target.value)}
          />
          {errors.pvRegistrationNumber && (
            <div className="itfd-field-error">
              {errors.pvRegistrationNumber}
            </div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label
            htmlFor="directorAppointmentDate"
            className="form-label itfd-form-label"
          >
            Director Appointment Date *
          </label>
          <input
            id="directorAppointmentDate"
            type="date"
            className={`form-control itfd-input ${
              errors.directorAppointmentDate ? 'is-invalid' : ''
            }`}
            value={form.directorAppointmentDate}
            onChange={(e) =>
              onChange('directorAppointmentDate', e.target.value)
            }
          />
          {errors.directorAppointmentDate && (
            <div className="itfd-field-error">
              {errors.directorAppointmentDate}
            </div>
          )}
        </div>

        <div className="col-12 col-md-8">
          <label
            htmlFor="companyAddress"
            className="form-label itfd-form-label"
          >
            Company Address *
          </label>
          <textarea
            id="companyAddress"
            rows={2}
            className={`form-control itfd-textarea ${
              errors.companyAddress ? 'is-invalid' : ''
            }`}
            placeholder="Registered office address of the company"
            value={form.companyAddress}
            onChange={(e) => onChange('companyAddress', e.target.value)}
          />
          {errors.companyAddress && (
            <div className="itfd-field-error">{errors.companyAddress}</div>
          )}
        </div>
      </div>
    </div>
  );
}
