import React, { useState, useMemo } from 'react';
import { Edit3, Plus, Trash2, Users, X } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { SHARE_CLASSES } from '../constants/formModules';
import { normalizeNic, validateShareholderItem } from '../utils/validation';
import { formatNumber } from '../utils/formatters';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_SHAREHOLDER = {
  fullName: '',
  shareholderType: 'Individual',
  idOrRegNumber: '',
  nationalityOrJurisdiction: '',
  shareClass: 'Ordinary Shares',
  numberOfShares: '',
  sharesTransferredInYear: '0',
  email: '',
  address: '',
};

export default function ShareholdersModule() {
  const {
    bundle,
    saving,
    addShareholder,
    editShareholder,
    removeShareholder,
    saveCurrentDraft,
    prevStep,
    nextStep,
    addFlash,
  } = useForm15();

  const [form, setForm] = useState(EMPTY_SHAREHOLDER);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const shareholders = bundle.shareholders || [];
  const totalHeldShares = useMemo(
    () => shareholders.reduce((sum, s) => sum + Number(s.numberOfShares || 0), 0),
    [shareholders]
  );

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    const updated = { ...form, [field]: val };
    setForm(updated);
    if (Object.keys(errors).length) setErrors(validateShareholderItem(updated, shareholders, editingId));
  };

  const resetForm = () => {
    setForm(EMPTY_SHAREHOLDER);
    setEditingId(null);
    setErrors({});
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const validationErrors = validateShareholderItem(form, shareholders, editingId);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      addFlash('Please fix the highlighted shareholder fields.', 'error');
      return;
    }

    const payload = {
      ...form,
      idOrRegNumber: normalizeNic(form.idOrRegNumber),
      email: form.email.trim(),
      numberOfShares: Number(form.numberOfShares),
      sharesTransferredInYear: Number(form.sharesTransferredInYear || 0),
    };

    if (editingId) {
      await editShareholder(editingId, payload);
    } else {
      await addShareholder(payload);
    }
    resetForm();
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      fullName: row.fullName || '',
      shareholderType: row.shareholderType || 'Individual',
      idOrRegNumber: row.idOrRegNumber || '',
      nationalityOrJurisdiction: row.nationalityOrJurisdiction || '',
      shareClass: row.shareClass || 'Ordinary Shares',
      numberOfShares: row.numberOfShares ?? '',
      sharesTransferredInYear: row.sharesTransferredInYear ?? '0',
      email: row.email || '',
      address: row.address || '',
    });
    setErrors({});
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <form className="glass reveal" onSubmit={handleSaveItem} noValidate>
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <Users size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>
                {editingId ? 'Edit Shareholder Record' : 'Add Shareholder'}
              </h3>
              <small>Stored in Firestore collection: shareholders</small>
            </div>
          </div>

          {editingId && (
            <button type="button" className="btn btn-sm" onClick={resetForm}>
              <X size={14} />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid g3">
          <div className={`field ${errors.fullName ? 'has-error' : ''}`}>
            <label htmlFor="shName">Full Name / Corporate Name *</label>
            <input
              id="shName"
              type="text"
              value={form.fullName}
              onChange={handleChange('fullName')}
              placeholder="Legal name of member"
            />
            {errors.fullName && <p className="err">{errors.fullName}</p>}
          </div>

          <div className={`field ${errors.shareholderType ? 'has-error' : ''}`}>
            <label htmlFor="shType">Shareholder Type *</label>
            <select
              id="shType"
              value={form.shareholderType}
              onChange={handleChange('shareholderType')}
            >
              <option value="Individual">Individual</option>
              <option value="Corporate">Corporate Entity</option>
            </select>
            {errors.shareholderType && <p className="err">{errors.shareholderType}</p>}
          </div>

          <div className={`field ${errors.idOrRegNumber ? 'has-error' : ''}`}>
            <label htmlFor="shId">NIC / Passport / Reg. No. *</label>
            <input
              id="shId"
              type="text"
              value={form.idOrRegNumber}
              onChange={handleChange('idOrRegNumber')}
            />
            {errors.idOrRegNumber && <p className="err">{errors.idOrRegNumber}</p>}
          </div>

          <div className="field">
            <label htmlFor="shNat">Nationality / Jurisdiction</label>
            <input
              id="shNat"
              type="text"
              value={form.nationalityOrJurisdiction}
              onChange={handleChange('nationalityOrJurisdiction')}
            />
          </div>

          <div className={`field ${errors.shareClass ? 'has-error' : ''}`}>
            <label htmlFor="shClass">Share Class *</label>
            <select
              id="shClass"
              value={form.shareClass}
              onChange={handleChange('shareClass')}
            >
              {SHARE_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
            {errors.shareClass && <p className="err">{errors.shareClass}</p>}
          </div>

          <div className={`field ${errors.numberOfShares ? 'has-error' : ''}`}>
            <label htmlFor="shShares">Shares Held *</label>
            <input
              id="shShares"
              type="number"
              min="1"
              value={form.numberOfShares}
              onChange={handleChange('numberOfShares')}
            />
            {errors.numberOfShares && <p className="err">{errors.numberOfShares}</p>}
          </div>

          <div className="field">
            <label htmlFor="shTransfer">Shares Transferred (Return Period)</label>
            <input
              id="shTransfer"
              type="number"
              min="0"
              value={form.sharesTransferredInYear}
              onChange={handleChange('sharesTransferredInYear')}
            />
          </div>

          <div className={`field ${errors.email ? 'has-error' : ''}`}>
            <label htmlFor="shEmail">Email Address</label>
            <input
              id="shEmail"
              type="email"
              value={form.email}
              onChange={handleChange('email')}
            />
            {errors.email && <p className="err">{errors.email}</p>}
          </div>

          <div className={`field field-span-2 ${errors.address ? 'has-error' : ''}`}>
            <label htmlFor="shAddress">Registered / Residential Address *</label>
            <textarea
              id="shAddress"
              rows={2}
              value={form.address}
              onChange={handleChange('address')}
            />
            {errors.address && <p className="err">{errors.address}</p>}
          </div>
        </div>

        <button type="submit" className="btn btn-green" disabled={saving}>
          {saving ? <span className="spinner" /> : <Plus size={16} />}
          {editingId ? 'Update Shareholder' : 'Add Shareholder'}
        </button>
      </form>

      <div className="glass reveal">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>Register of Members ({shareholders.length})</h3>
          <span className="badge gold">Total Shares Held: {formatNumber(totalHeldShares)}</span>
        </div>

        {shareholders.length === 0 ? (
          <div className="empty-box">
            <h3>No Shareholders Recorded</h3>
            <p style={{ margin: 0 }}>Add every current shareholder holding shares on the return date.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>ID / Reg No.</th>
                  <th>Class</th>
                  <th>Shares Held</th>
                  <th>Holding %</th>
                  <th>Address</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shareholders.map((row) => {
                  const pct =
                    totalHeldShares > 0
                      ? ((Number(row.numberOfShares || 0) / totalHeldShares) * 100).toFixed(2)
                      : '0.00';
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.fullName}</strong>
                      </td>
                      <td>
                        <span className="badge cyan">{row.shareholderType}</span>
                      </td>
                      <td>{row.idOrRegNumber}</td>
                      <td>{row.shareClass}</td>
                      <td>{formatNumber(row.numberOfShares)}</td>
                      <td>{pct}%</td>
                      <td>{row.address}</td>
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
                            onClick={() => removeShareholder(row.id)}
                            disabled={saving}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => saveCurrentDraft('shareholders')}
          onContinue={nextStep}
          continueLabel="Continue to Directors & Secretary"
        />
      </div>
    </div>
  );
}
