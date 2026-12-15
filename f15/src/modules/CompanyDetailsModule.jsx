import React, { useState, useEffect } from 'react';
import { Building2, Trash2 } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { COMPANY_TYPES } from '../constants/formModules';
import { validateCompanyDetails } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const INITIAL_COMPANY = {
  companyName: '',
  registrationNumber: '',
  previousName: '',
  companyType: '',
  incorporationDate: '',
  annualReturnDate: '',
  financialYearEnd: '',
  businessActivity: '',
  registeredAddress: '',
  postalAddress: '',
  email: '',
  phone: '',
  website: '',
  taxId: '',
};

export default function CompanyDetailsModule() {
  const {
    bundle,
    applicationId,
    saving,
    saveCompanyDetails,
    removeApplication,
    addFlash,
    applicationsList,
  } = useForm15();

  const [form, setForm] = useState(INITIAL_COMPANY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (bundle.company) {
      setForm({ ...INITIAL_COMPANY, ...bundle.company });
    } else {
      setForm(INITIAL_COMPANY);
    }
    setErrors({});
  }, [bundle.company, applicationId]);

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    const updated = { ...form, [field]: val, applicationId };
    setForm(updated);
    if (Object.keys(errors).length) setErrors(validateCompanyDetails(updated, applicationsList));
  };

  const handleSave = async (goNext) => {
    const validationErrors = validateCompanyDetails({ ...form, applicationId }, applicationsList);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      addFlash('Please fix the highlighted Company Details fields.', 'error');
      return;
    }
    await saveCompanyDetails({ ...form, companyName: form.companyName.trim().replace(/\s+/g, ' '), email: form.email.trim() }, { goNext });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await handleSave(true);
  };

  return (
    <form className="glass reveal" onSubmit={handleSubmit} noValidate>
      <div className="row between" style={{ marginBottom: '1.2rem' }}>
        <div className="row" style={{ gap: '.65rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}>
            <Building2 size={20} />
          </span>
          <div>
            <h3 style={{ margin: 0 }}>Corporate Identity &amp; Return Dates</h3>
            <small>Stored in Firestore collection: companies</small>
          </div>
        </div>

        {applicationId && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={saving}
            onClick={() => removeApplication(applicationId)}
          >
            <Trash2 size={14} />
            Delete Application
          </button>
        )}
      </div>

      {Object.keys(errors).length > 0 && (
        <div className="alert-bad" role="alert">
          Please complete all required corporate fields before continuing.
        </div>
      )}

      <div className="grid g2">
        <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
          <label htmlFor="companyName">Registered Company Name *</label>
          <input
            id="companyName"
            type="text"
            value={form.companyName}
            onChange={handleChange('companyName')}
            placeholder="Enter exact registered company name"
            aria-invalid={Boolean(errors.companyName)}
          />
          {errors.companyName && <p className="err">{errors.companyName}</p>}
        </div>

        <div className={`field ${errors.registrationNumber ? 'has-error' : ''}`}>
          <label htmlFor="registrationNumber">Company Registration Number *</label>
          <input
            id="registrationNumber"
            type="text"
            value={form.registrationNumber}
            onChange={handleChange('registrationNumber')}
            placeholder="e.g. PV 00000000"
          />
          {errors.registrationNumber && <p className="err">{errors.registrationNumber}</p>}
        </div>

        <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
          <label htmlFor="companyType">Company Type / Category *</label>
          <select
            id="companyType"
            value={form.companyType}
            onChange={handleChange('companyType')}
          >
            <option value="">Select company type</option>
            {COMPANY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errors.companyType && <p className="err">{errors.companyType}</p>}
        </div>

        <div className="field">
          <label htmlFor="previousName">Former Company Name (if changed during period)</label>
          <input
            id="previousName"
            type="text"
            value={form.previousName}
            onChange={handleChange('previousName')}
            placeholder="Optional"
          />
        </div>

        <div className={`field ${errors.incorporationDate ? 'has-error' : ''}`}>
          <label htmlFor="incorporationDate">Date of Incorporation *</label>
          <input
            id="incorporationDate"
            type="date"
            value={form.incorporationDate}
            onChange={handleChange('incorporationDate')}
          />
          {errors.incorporationDate && <p className="err">{errors.incorporationDate}</p>}
        </div>

        <div className={`field ${errors.annualReturnDate ? 'has-error' : ''}`}>
          <label htmlFor="annualReturnDate">Annual Return Made-Up Date *</label>
          <input
            id="annualReturnDate"
            type="date"
            value={form.annualReturnDate}
            onChange={handleChange('annualReturnDate')}
          />
          {errors.annualReturnDate && <p className="err">{errors.annualReturnDate}</p>}
        </div>

        <div className={`field ${errors.financialYearEnd ? 'has-error' : ''}`}>
          <label htmlFor="financialYearEnd">Financial Year-End Date *</label>
          <input
            id="financialYearEnd"
            type="date"
            value={form.financialYearEnd}
            onChange={handleChange('financialYearEnd')}
          />
          {errors.financialYearEnd && <p className="err">{errors.financialYearEnd}</p>}
        </div>

        <div className="field">
          <label htmlFor="taxId">Tax / TIN Reference</label>
          <input
            id="taxId"
            type="text"
            value={form.taxId}
            onChange={handleChange('taxId')}
            placeholder="Optional statutory tax reference"
          />
        </div>

        <div className={`field ${errors.email ? 'has-error' : ''}`}>
          <label htmlFor="companyEmail">Official Corporate Email *</label>
          <input
            id="companyEmail"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="compliance@company.com"
          />
          {errors.email && <p className="err">{errors.email}</p>}
        </div>

        <div className={`field ${errors.phone ? 'has-error' : ''}`}>
          <label htmlFor="companyPhone">Contact Telephone *</label>
          <input
            id="companyPhone"
            type="tel"
            value={form.phone}
            onChange={handleChange('phone')}
            placeholder="0771234567"
            inputMode="numeric"
            maxLength={10}
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone && <p className="err">{errors.phone}</p>}
        </div>

        <div className="field field-span-2">
          <label htmlFor="businessActivity">Principal Business Activity</label>
          <input
            id="businessActivity"
            type="text"
            value={form.businessActivity}
            onChange={handleChange('businessActivity')}
            placeholder="Primary industry / commercial operations"
          />
        </div>

        <div className={`field field-span-2 ${errors.registeredAddress ? 'has-error' : ''}`}>
          <label htmlFor="registeredAddress">Registered Office Address *</label>
          <textarea
            id="registeredAddress"
            rows={3}
            value={form.registeredAddress}
            onChange={handleChange('registeredAddress')}
            placeholder="Full physical street address of the registered office"
          />
          {errors.registeredAddress && <p className="err">{errors.registeredAddress}</p>}
        </div>

        <div className="field field-span-2">
          <label htmlFor="postalAddress">Postal / Correspondence Address</label>
          <textarea
            id="postalAddress"
            rows={2}
            value={form.postalAddress}
            onChange={handleChange('postalAddress')}
            placeholder="Leave blank if identical to registered office address"
          />
        </div>
      </div>

      <ModuleFooter
        showPrev={false}
        saving={saving}
        onSaveDraft={() => handleSave(false)}
        continueType="submit"
        continueLabel="Save & Continue to Share Capital"
      />
    </form>
  );
}
