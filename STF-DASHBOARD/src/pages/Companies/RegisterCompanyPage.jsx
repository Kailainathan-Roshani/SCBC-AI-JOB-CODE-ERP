import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { validateCompanyForm } from '../../utils/validators';
import { saveCompany } from '../../services/companyService';

const EMPTY_FORM = {
  companyName: '',
  tinNumber: '',
  brNumber: '',
  companyType: 'Private Limited',
  businessAddress: '',
  phoneNumber: '',
  emailId: '',
  contactPersonName: '',
  ssclRegistered: 'Yes',
  ssclRegistrationNumber: '',
  ssclRegistrationDate: '',
  vatRegistered: 'No',
  vatNumber: '',
  registrationStatus: 'Active',
};

export default function RegisterCompanyPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { companies, appSettings, addFlash } = useApp();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      const found = companies.find((c) => c.id === id);
      if (found) {
        setForm({ ...EMPTY_FORM, ...found });
      }
    }
  }, [isEdit, id, companies]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validation = validateCompanyForm(form, appSettings);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      addFlash('Please fix the highlighted validation errors.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveCompany(form, { existingId: isEdit ? id : null });
      addFlash(
        isEdit ? 'Company record updated successfully.' : 'Company registered successfully.',
        'success'
      );
      navigate('/companies');
    } catch (err) {
      addFlash(err?.message || 'Unable to save company.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Company Management</span>
          <h1>{isEdit ? 'Edit Company Details' : 'Register Company'}</h1>
          <p style={{ marginBottom: 0 }}>
            {isEdit
              ? 'Update authorized taxpayer master details.'
              : 'Add a new taxpayer company to the STF SSCL registry.'}
          </p>
        </div>
        <Link to="/companies" className="btn">
          <ArrowLeft size={15} /> Back to All Companies
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="glass" noValidate>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>1. Taxpayer Identification & Business Information</h3>
          <small>TIN Format: {appSettings?.tinFormatHint || '9 digits'}</small>
        </div>

        <div className="grid g2">
          <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
            <label>Company Name *</label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="e.g. Lanka Horizon Exports (Pvt) Ltd"
            />
            {errors.companyName && <p className="err">{errors.companyName}</p>}
          </div>

          <div className={`field ${errors.tinNumber ? 'has-error' : ''}`}>
            <label>TIN Number *</label>
            <input
              type="text"
              value={form.tinNumber}
              onChange={(e) => updateField('tinNumber', e.target.value)}
              placeholder="9-digit TIN (e.g. 114029384)"
            />
            {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
          </div>

          <div className={`field ${errors.brNumber ? 'has-error' : ''}`}>
            <label>BR Number *</label>
            <input
              type="text"
              value={form.brNumber}
              onChange={(e) => updateField('brNumber', e.target.value)}
              placeholder="e.g. PV 00219483"
            />
            {errors.brNumber && <p className="err">{errors.brNumber}</p>}
          </div>

          <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
            <label>Company Type *</label>
            <select
              value={form.companyType}
              onChange={(e) => updateField('companyType', e.target.value)}
            >
              <option value="Private Limited">Private Limited</option>
              <option value="Partnership">Partnership</option>
              <option value="Sole Proprietor">Sole Proprietor</option>
              <option value="Other">Other</option>
            </select>
            {errors.companyType && <p className="err">{errors.companyType}</p>}
          </div>
        </div>

        <div className={`field ${errors.businessAddress ? 'has-error' : ''}`}>
          <label>Business Address *</label>
          <textarea
            rows={2}
            value={form.businessAddress}
            onChange={(e) => updateField('businessAddress', e.target.value)}
            placeholder="Registered business address"
          />
          {errors.businessAddress && <p className="err">{errors.businessAddress}</p>}
        </div>

        <div className="grid g3">
          <div className={`field ${errors.phoneNumber ? 'has-error' : ''}`}>
            <label>Phone Number (10 digits) *</label>
            <input
              type="tel"
              value={form.phoneNumber}
              onChange={(e) => updateField('phoneNumber', e.target.value)}
              placeholder="0112345678"
            />
            {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
          </div>

          <div className={`field ${errors.emailId ? 'has-error' : ''}`}>
            <label>Email ID *</label>
            <input
              type="email"
              value={form.emailId}
              onChange={(e) => updateField('emailId', e.target.value)}
              placeholder="tax@company.lk"
            />
            {errors.emailId && <p className="err">{errors.emailId}</p>}
          </div>

          <div className={`field ${errors.contactPersonName ? 'has-error' : ''}`}>
            <label>Contact Person Name *</label>
            <input
              type="text"
              value={form.contactPersonName}
              onChange={(e) => updateField('contactPersonName', e.target.value)}
              placeholder="Finance Manager / Director"
            />
            {errors.contactPersonName && <p className="err">{errors.contactPersonName}</p>}
          </div>
        </div>

        <div className="form-section-head" style={{ marginTop: '1rem' }}>
          <h3 style={{ margin: 0 }}>2. SSCL & VAT Registration Details</h3>
        </div>

        <div className="grid g3">
          <div className="field">
            <label>SSCL Registered *</label>
            <select
              value={form.ssclRegistered}
              onChange={(e) => updateField('ssclRegistered', e.target.value)}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className={`field ${errors.ssclRegistrationNumber ? 'has-error' : ''}`}>
            <label>
              SSCL Registration Number {form.ssclRegistered === 'Yes' ? '*' : '(Optional)'}
            </label>
            <input
              type="text"
              disabled={form.ssclRegistered !== 'Yes'}
              value={form.ssclRegistrationNumber}
              onChange={(e) => updateField('ssclRegistrationNumber', e.target.value)}
              placeholder="SSCL registration number"
            />
            {errors.ssclRegistrationNumber && (
              <p className="err">{errors.ssclRegistrationNumber}</p>
            )}
          </div>

          <div className="field">
            <label>SSCL Registration Date</label>
            <input
              type="date"
              disabled={form.ssclRegistered !== 'Yes'}
              value={form.ssclRegistrationDate}
              onChange={(e) => updateField('ssclRegistrationDate', e.target.value)}
            />
          </div>

          <div className="field">
            <label>VAT Registered *</label>
            <select
              value={form.vatRegistered}
              onChange={(e) => updateField('vatRegistered', e.target.value)}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className={`field ${errors.vatNumber ? 'has-error' : ''}`}>
            <label>VAT Number {form.vatRegistered === 'Yes' ? '*' : '(Optional)'}</label>
            <input
              type="text"
              disabled={form.vatRegistered !== 'Yes'}
              value={form.vatNumber}
              onChange={(e) => updateField('vatNumber', e.target.value)}
              placeholder="VAT registration number"
            />
            {errors.vatNumber && <p className="err">{errors.vatNumber}</p>}
          </div>

          <div className="field">
            <label>Registration Status</label>
            <select
              value={form.registrationStatus}
              onChange={(e) => updateField('registrationStatus', e.target.value)}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/companies" className="btn">
            Cancel
          </Link>
          <button type="submit" className="btn btn-gold" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Company' : 'Register Company'}
          </button>
        </div>
      </form>
    </div>
  );
}
