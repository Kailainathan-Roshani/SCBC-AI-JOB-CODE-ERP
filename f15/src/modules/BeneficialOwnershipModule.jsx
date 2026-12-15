import React, { useState } from 'react';
import { Edit3, KeyRound, Plus, Trash2, X } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { normalizeNic, validateBeneficialOwnerItem } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_BO = {
  fullName: '',
  idOrPassport: '',
  nationality: '',
  ownershipPercentage: '',
  votingRightsPercentage: '',
  controlNature: 'Direct Shareholding (>= 10%)',
  effectiveDate: '',
  isPoliticallyExposed: false,
  residentialAddress: '',
};

const CONTROL_NATURES = [
  'Direct Shareholding (>= 10%)',
  'Indirect Shareholding via Intermediate Entity',
  'Voting Rights Control',
  'Right to Appoint / Remove Majority of Board',
  'Significant Influence or Effective Control',
];

export default function BeneficialOwnershipModule() {
  const {
    bundle,
    saving,
    addBeneficialOwner,
    editBeneficialOwner,
    removeBeneficialOwner,
    setBeneficialOwnershipNotApplicable,
    saveCurrentDraft,
    prevStep,
    nextStep,
    addFlash,
  } = useForm15();

  const [form, setForm] = useState(EMPTY_BO);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const owners = bundle.beneficialOwners || [];
  const notApplicable = Boolean(bundle.application?.beneficialOwnershipNotApplicable);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    const updated = { ...form, [field]: val };
    setForm(updated);
    if (Object.keys(errors).length) setErrors(validateBeneficialOwnerItem(updated, owners, editingId));
  };

  const resetForm = () => {
    setForm(EMPTY_BO);
    setEditingId(null);
    setErrors({});
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const errs = validateBeneficialOwnerItem(form, owners, editingId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      addFlash('Please fix the highlighted beneficial ownership fields.', 'error');
      return;
    }

    const payload = {
      ...form,
      idOrPassport: normalizeNic(form.idOrPassport),
      ownershipPercentage: Number(form.ownershipPercentage),
      votingRightsPercentage: form.votingRightsPercentage
        ? Number(form.votingRightsPercentage)
        : Number(form.ownershipPercentage),
    };

    if (editingId) {
      await editBeneficialOwner(editingId, payload);
    } else {
      await addBeneficialOwner(payload);
    }
    resetForm();
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      fullName: row.fullName || '',
      idOrPassport: row.idOrPassport || '',
      nationality: row.nationality || '',
      ownershipPercentage: row.ownershipPercentage ?? '',
      votingRightsPercentage: row.votingRightsPercentage ?? '',
      controlNature: row.controlNature || CONTROL_NATURES[0],
      effectiveDate: row.effectiveDate || '',
      isPoliticallyExposed: Boolean(row.isPoliticallyExposed),
      residentialAddress: row.residentialAddress || '',
    });
    setErrors({});
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <div className="glass reveal">
        <div className="row between">
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <KeyRound size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>Register of Ultimate Beneficial Owners</h3>
              <small>Stored in Firestore collection: beneficialOwners</small>
            </div>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={notApplicable}
              disabled={saving || owners.length > 0}
              onChange={(e) => setBeneficialOwnershipNotApplicable(e.target.checked)}
            />
            <span>No natural person meets threshold (exempt / none)</span>
          </label>
        </div>
      </div>

      {!notApplicable && (
        <form className="glass reveal" onSubmit={handleSaveItem} noValidate>
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>
              {editingId ? 'Edit Beneficial Owner' : 'Add Beneficial Owner'}
            </h3>
            {editingId && (
              <button type="button" className="btn btn-sm" onClick={resetForm}>
                <X size={14} />
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid g3">
            <div className={`field ${errors.fullName ? 'has-error' : ''}`}>
              <label htmlFor="boName">Full Legal Name *</label>
              <input
                id="boName"
                type="text"
                value={form.fullName}
                onChange={handleChange('fullName')}
              />
              {errors.fullName && <p className="err">{errors.fullName}</p>}
            </div>

            <div className={`field ${errors.idOrPassport ? 'has-error' : ''}`}>
              <label htmlFor="boId">NIC / Passport No. *</label>
              <input
                id="boId"
                type="text"
                value={form.idOrPassport}
                onChange={handleChange('idOrPassport')}
              />
              {errors.idOrPassport && <p className="err">{errors.idOrPassport}</p>}
            </div>

            <div className={`field ${errors.nationality ? 'has-error' : ''}`}>
              <label htmlFor="boNat">Nationality *</label>
              <input
                id="boNat"
                type="text"
                value={form.nationality}
                onChange={handleChange('nationality')}
              />
              {errors.nationality && <p className="err">{errors.nationality}</p>}
            </div>

            <div className={`field ${errors.ownershipPercentage ? 'has-error' : ''}`}>
              <label htmlFor="boPct">Effective Ownership (%) *</label>
              <input
                id="boPct"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                value={form.ownershipPercentage}
                onChange={handleChange('ownershipPercentage')}
              />
              {errors.ownershipPercentage && <p className="err">{errors.ownershipPercentage}</p>}
            </div>

            <div className="field">
              <label htmlFor="boVote">Voting Control (%)</label>
              <input
                id="boVote"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.votingRightsPercentage}
                onChange={handleChange('votingRightsPercentage')}
              />
            </div>

            <div className={`field ${errors.effectiveDate ? 'has-error' : ''}`}>
              <label htmlFor="boDate">Date Became Beneficial Owner *</label>
              <input
                id="boDate"
                type="date"
                value={form.effectiveDate}
                onChange={handleChange('effectiveDate')}
              />
              {errors.effectiveDate && <p className="err">{errors.effectiveDate}</p>}
            </div>

            <div className={`field field-span-2 ${errors.controlNature ? 'has-error' : ''}`}>
              <label htmlFor="boControl">Nature of Ownership or Control *</label>
              <select
                id="boControl"
                value={form.controlNature}
                onChange={handleChange('controlNature')}
              >
                {CONTROL_NATURES.map((nature) => (
                  <option key={nature} value={nature}>
                    {nature}
                  </option>
                ))}
              </select>
              {errors.controlNature && <p className="err">{errors.controlNature}</p>}
            </div>

            <div className="field" style={{ justifyContent: 'center' }}>
              <label className="check" style={{ marginTop: '1.1rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.isPoliticallyExposed)}
                  onChange={handleChange('isPoliticallyExposed')}
                />
                <span>Politically Exposed Person (PEP)</span>
              </label>
            </div>

            <div className={`field field-span-2 ${errors.residentialAddress ? 'has-error' : ''}`}>
              <label htmlFor="boAddr">Residential Address *</label>
              <textarea
                id="boAddr"
                rows={2}
                value={form.residentialAddress}
                onChange={handleChange('residentialAddress')}
              />
              {errors.residentialAddress && <p className="err">{errors.residentialAddress}</p>}
            </div>
          </div>

          <button type="submit" className="btn btn-green" disabled={saving}>
            {saving ? <span className="spinner" /> : <Plus size={16} />}
            {editingId ? 'Update Beneficial Owner' : 'Add Beneficial Owner'}
          </button>
        </form>
      )}

      <div className="glass reveal">
        <h3 style={{ marginBottom: '1rem' }}>Recorded Beneficial Owners ({owners.length})</h3>

        {notApplicable ? (
          <div className="alert-ok">
            No natural person holds registrable beneficial ownership or effective control for this
            return period.
          </div>
        ) : owners.length === 0 ? (
          <div className="empty-box">
            <h3>No Beneficial Owners Listed</h3>
            <p style={{ margin: 0 }}>
              Add beneficial owners above or tick &ldquo;No natural person meets threshold&rdquo;.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>ID / Passport</th>
                  <th>Ownership</th>
                  <th>Control Nature</th>
                  <th>Effective Date</th>
                  <th>PEP</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {owners.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.fullName}</strong>
                    </td>
                    <td>{row.idOrPassport}</td>
                    <td>
                      <span className="badge gold">{row.ownershipPercentage}%</span>
                    </td>
                    <td>{row.controlNature}</td>
                    <td>{row.effectiveDate}</td>
                    <td>
                      <span className={`badge ${row.isPoliticallyExposed ? 'warn' : 'muted'}`}>
                        {row.isPoliticallyExposed ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleEdit(row)}
                          disabled={saving}
                        >
                          <Edit3 size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => removeBeneficialOwner(row.id)}
                          disabled={saving}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => saveCurrentDraft('beneficial-ownership')}
          onContinue={nextStep}
          continueLabel="Continue to Attachments"
        />
      </div>
    </div>
  );
}
