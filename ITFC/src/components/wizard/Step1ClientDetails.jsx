import React from 'react';
import { User, CreditCard, Phone, MapPin } from 'lucide-react';

export default function Step1ClientDetails({ formData, errors = {}, onChange }) {
  const updateField = (field, value) => {
    onChange({
      ...formData,
      [field]: value,
    });
  };

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <User size={18} className="text-scbc-gold" />
          <h2 className="h6 mb-0 fw-bold">Step 1 — Client Basic Details</h2>
        </div>
        <span className="small text-scbc-muted">Required taxpayer profile fields</span>
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label" htmlFor="itfc-fullName">
              Full Name <span className="text-danger">*</span>
            </label>
            <input
              id="itfc-fullName"
              type="text"
              className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
              placeholder="e.g. K. M. Perera"
              value={formData.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
            />
            {errors.fullName && (
              <div className="invalid-feedback">{errors.fullName}</div>
            )}
          </div>

          <div className="col-md-6">
            <label className="form-label" htmlFor="itfc-nic">
              NIC Number <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary text-scbc-muted">
                <CreditCard size={15} />
              </span>
              <input
                id="itfc-nic"
                type="text"
                className={`form-control font-mono ${errors.nic ? 'is-invalid' : ''}`}
                placeholder="9 digits + V/X or 12 digits"
                value={formData.nic}
                onChange={(e) =>
                  updateField('nic', e.target.value.toUpperCase())
                }
              />
              {errors.nic && <div className="invalid-feedback">{errors.nic}</div>}
            </div>
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="itfc-phone">
              Primary Contact Number <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary text-scbc-muted">
                <Phone size={15} />
              </span>
              <input
                id="itfc-phone"
                type="tel"
                className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                placeholder="e.g. 0771234567"
                value={formData.phone}
                onChange={(e) => updateField('phone', e.target.value)}
              />
              {errors.phone && (
                <div className="invalid-feedback">{errors.phone}</div>
              )}
            </div>
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="itfc-secondaryPhone">
              Secondary Contact Number
            </label>
            <input
              id="itfc-secondaryPhone"
              type="tel"
              className="form-control"
              placeholder="Optional alternate phone"
              value={formData.secondaryPhone}
              onChange={(e) => updateField('secondaryPhone', e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <label className="form-label" htmlFor="itfc-email">
              Email Address
            </label>
            <input
              id="itfc-email"
              type="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              placeholder="Optional client email"
              value={formData.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>

          <div className="col-md-8">
            <label className="form-label" htmlFor="itfc-address">
              Residential Address <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary text-scbc-muted">
                <MapPin size={15} />
              </span>
              <input
                id="itfc-address"
                type="text"
                className={`form-control ${errors.address ? 'is-invalid' : ''}`}
                placeholder="No., Street, City / Town"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
              />
              {errors.address && (
                <div className="invalid-feedback">{errors.address}</div>
              )}
            </div>
          </div>

          <div className="col-md-2">
            <label className="form-label" htmlFor="itfc-assessmentYear">
              Assessment Year <span className="text-danger">*</span>
            </label>
            <input
              id="itfc-assessmentYear"
              type="text"
              className={`form-control font-mono ${
                errors.assessmentYear ? 'is-invalid' : ''
              }`}
              placeholder="e.g. 2025/2026"
              value={formData.assessmentYear}
              onChange={(e) => updateField('assessmentYear', e.target.value)}
            />
            {errors.assessmentYear && (
              <div className="invalid-feedback">{errors.assessmentYear}</div>
            )}
          </div>

          <div className="col-md-2">
            <label className="form-label" htmlFor="itfc-tinNumber">
              Existing TIN (Optional)
            </label>
            <input
              id="itfc-tinNumber"
              type="text"
              className="form-control font-mono"
              placeholder="If already issued"
              value={formData.tinNumber}
              onChange={(e) => updateField('tinNumber', e.target.value)}
            />
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="itfc-clientNotes">
              Additional Client Notes
            </label>
            <textarea
              id="itfc-clientNotes"
              rows="2"
              className="form-control"
              placeholder="Optional background notes or special taxpayer instructions"
              value={formData.clientNotes}
              onChange={(e) => updateField('clientNotes', e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
