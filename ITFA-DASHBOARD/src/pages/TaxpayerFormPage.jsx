import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { GENDERS, MARITAL_STATUSES } from '../utils/constants';
import { validateTaxpayerForm } from '../utils/validators';
import { getClientById, saveClient } from '../services/firestoreService';
import LoadingSpinner from '../components/LoadingSpinner';

const INITIAL_FORM = {
  fullName: '',
  nicNumber: '',
  tinNumber: '',
  vtinNumber: '',
  dateOfBirth: '',
  gender: '',
  maritalStatus: 'Single',
  spouseName: '',
  residentialAddress: '',
  phoneNumber: '',
  emailAddress: '',
  bankName: '',
  bankBranch: '',
  bankAccountNumber: '',
  bankAccountHolder: '',
};

export default function TaxpayerFormPage() {
  const { clientId } = useParams();
  const isEdit = Boolean(clientId);
  const navigate = useNavigate();
  const { settings, workingAsStaff, refreshAll, showFlash } = useITFA();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const data = await getClientById(clientId);
        if (active && data) {
          setForm({ ...INITIAL_FORM, ...data });
        } else if (active) {
          showFlash('Taxpayer record not found.', 'error');
          navigate('/taxpayers');
        }
      } catch (err) {
        if (active) showFlash(err.message || 'Failed to load taxpayer.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [clientId, isEdit, navigate, showFlash]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateTaxpayerForm(form, settings);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showFlash('Please fix the highlighted validation errors.', 'error');
      return;
    }

    setSaving(true);
    try {
      const savedId = await saveClient(form, isEdit ? clientId : null, workingAsStaff);
      await refreshAll();
      showFlash(
        isEdit
          ? 'Taxpayer profile updated successfully.'
          : `Taxpayer registered successfully (Client ID: ${savedId}).`,
        'success'
      );
      navigate(`/taxpayers/${savedId}`);
    } catch (err) {
      showFlash(err.message || 'Failed to save taxpayer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading taxpayer details..." />;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">TAXPAYERS</div>
          <h1 className="mb-1">
            {isEdit ? `Edit Taxpayer (${clientId})` : 'Register New Taxpayer'}
          </h1>
          <p className="mb-0">
            Personal details are stored independently from assessment-year ITFA filings with duplicate TIN &amp; NIC prevention.
          </p>
        </div>
        <button type="button" className="btn-itfa" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left" /> Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="glass" noValidate>
        <h3 className="mb-3 text-warning">Personal Information</h3>
        <div className="row g-3">
          <div className="col-md-6">
            <div className={`field${errors.fullName ? ' has-error' : ''}`}>
              <label htmlFor="fullName">Full Name *</label>
              <input
                id="fullName"
                type="text"
                value={form.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                placeholder="Individual taxpayer full legal name"
              />
              {errors.fullName && <p className="err">{errors.fullName}</p>}
            </div>
          </div>

          <div className="col-md-3">
            <div className={`field${errors.nicNumber ? ' has-error' : ''}`}>
              <label htmlFor="nicNumber">NIC Number *</label>
              <input
                id="nicNumber"
                type="text"
                value={form.nicNumber}
                onChange={(e) => setField('nicNumber', e.target.value)}
                placeholder="12 digits or 9 digits + V/X"
              />
              {errors.nicNumber && <p className="err">{errors.nicNumber}</p>}
            </div>
          </div>

          <div className="col-md-3">
            <div className={`field${errors.tinNumber ? ' has-error' : ''}`}>
              <label htmlFor="tinNumber">TIN Number *</label>
              <input
                id="tinNumber"
                type="text"
                value={form.tinNumber}
                onChange={(e) => setField('tinNumber', e.target.value)}
                placeholder="10-digit TIN"
              />
              {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
            </div>
          </div>

          <div className="col-md-3">
            <div className={`field${errors.vtinNumber ? ' has-error' : ''}`}>
              <label htmlFor="vtinNumber">VTIN Number</label>
              <input
                id="vtinNumber"
                type="text"
                value={form.vtinNumber}
                onChange={(e) => setField('vtinNumber', e.target.value)}
                placeholder="Optional"
              />
              {errors.vtinNumber && <p className="err">{errors.vtinNumber}</p>}
            </div>
          </div>

          <div className="col-md-3">
            <div className="field">
              <label htmlFor="dateOfBirth">Date of Birth</label>
              <input
                id="dateOfBirth"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setField('dateOfBirth', e.target.value)}
              />
            </div>
          </div>

          <div className="col-md-3">
            <div className="field">
              <label htmlFor="gender">Gender</label>
              <select
                id="gender"
                value={form.gender}
                onChange={(e) => setField('gender', e.target.value)}
              >
                <option value="">Select...</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-3">
            <div className="field">
              <label htmlFor="maritalStatus">Marital Status</label>
              <select
                id="maritalStatus"
                value={form.maritalStatus}
                onChange={(e) => setField('maritalStatus', e.target.value)}
              >
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.maritalStatus === 'Married' && (
            <div className="col-md-6">
              <div className={`field${errors.spouseName ? ' has-error' : ''}`}>
                <label htmlFor="spouseName">Spouse Name *</label>
                <input
                  id="spouseName"
                  type="text"
                  value={form.spouseName}
                  onChange={(e) => setField('spouseName', e.target.value)}
                  placeholder="Required when Married"
                />
                {errors.spouseName && <p className="err">{errors.spouseName}</p>}
              </div>
            </div>
          )}

          <div className="col-md-3">
            <div className={`field${errors.phoneNumber ? ' has-error' : ''}`}>
              <label htmlFor="phoneNumber">Phone Number</label>
              <input
                id="phoneNumber"
                type="tel"
                value={form.phoneNumber}
                onChange={(e) => setField('phoneNumber', e.target.value)}
                placeholder="10 digits e.g. 0771234567"
              />
              {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
            </div>
          </div>

          <div className="col-md-3">
            <div className={`field${errors.emailAddress ? ' has-error' : ''}`}>
              <label htmlFor="emailAddress">Email Address</label>
              <input
                id="emailAddress"
                type="email"
                value={form.emailAddress}
                onChange={(e) => setField('emailAddress', e.target.value)}
                placeholder="taxpayer@example.com"
              />
              {errors.emailAddress && <p className="err">{errors.emailAddress}</p>}
            </div>
          </div>

          <div className="col-12">
            <div className="field">
              <label htmlFor="residentialAddress">Residential Address</label>
              <textarea
                id="residentialAddress"
                rows={2}
                value={form.residentialAddress}
                onChange={(e) => setField('residentialAddress', e.target.value)}
                placeholder="Full residential address"
              />
            </div>
          </div>
        </div>

        <hr className="border-secondary border-opacity-25 my-4" />
        <h3 className="mb-2 text-info">Bank Account Information (Required if Refund Claimed)</h3>
        <div className="row g-3">
          <div className="col-md-3">
            <div className="field">
              <label htmlFor="bankName">Bank Name</label>
              <input
                id="bankName"
                type="text"
                value={form.bankName}
                onChange={(e) => setField('bankName', e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field">
              <label htmlFor="bankBranch">Bank Branch</label>
              <input
                id="bankBranch"
                type="text"
                value={form.bankBranch}
                onChange={(e) => setField('bankBranch', e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field">
              <label htmlFor="bankAccountNumber">Account Number</label>
              <input
                id="bankAccountNumber"
                type="text"
                value={form.bankAccountNumber}
                onChange={(e) => setField('bankAccountNumber', e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field">
              <label htmlFor="bankAccountHolder">Account Holder Name</label>
              <input
                id="bankAccountHolder"
                type="text"
                value={form.bankAccountHolder}
                onChange={(e) => setField('bankAccountHolder', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-end gap-2 mt-3">
          <button
            type="button"
            className="btn-itfa"
            onClick={() => navigate('/taxpayers')}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn-itfa btn-gold" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner-border spinner-border-sm" /> Saving...
              </>
            ) : isEdit ? (
              'Update Taxpayer'
            ) : (
              'Register Taxpayer'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
