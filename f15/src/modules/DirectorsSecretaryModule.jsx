import React, { useState, useEffect } from 'react';
import { Briefcase, Edit3, Plus, Trash2, UserCheck, X } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { normalizeNic, validateDirectorItem, validateSecretary } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_DIRECTOR = {
  fullName: '',
  designation: 'Director',
  idOrPassport: '',
  nationality: '',
  appointmentDate: '',
  cessationDate: '',
  email: '',
  residentialAddress: '',
};

const EMPTY_SECRETARY = {
  fullName: '',
  secretaryType: 'Individual',
  qualificationOrRegNo: '',
  appointmentDate: '',
  email: '',
  phone: '',
  address: '',
};

const DESIGNATIONS = [
  'Director',
  'Managing Director',
  'Executive Director',
  'Non-Executive Director',
  'Alternate Director',
];

export default function DirectorsSecretaryModule() {
  const {
    bundle,
    applicationId,
    saving,
    addDirector,
    editDirector,
    removeDirector,
    saveSecretary,
    prevStep,
    addFlash,
  } = useForm15();

  const [dirForm, setDirForm] = useState(EMPTY_DIRECTOR);
  const [editingDirId, setEditingDirId] = useState(null);
  const [dirErrors, setDirErrors] = useState({});

  const [secForm, setSecForm] = useState(EMPTY_SECRETARY);
  const [secErrors, setSecErrors] = useState({});

  const directors = bundle.directors || [];

  useEffect(() => {
    if (bundle.secretary) {
      setSecForm({ ...EMPTY_SECRETARY, ...bundle.secretary });
    } else {
      setSecForm(EMPTY_SECRETARY);
    }
    setSecErrors({});
  }, [bundle.secretary, applicationId]);

  const handleDirChange = (field) => (e) => {
    const val = e.target.value;
    const updated = { ...dirForm, [field]: val };
    setDirForm(updated);
    if (Object.keys(dirErrors).length) setDirErrors(validateDirectorItem(updated, directors, editingDirId));
  };

  const handleSecChange = (field) => (e) => {
    const val = e.target.value;
    const updated = { ...secForm, [field]: val };
    setSecForm(updated);
    if (Object.keys(secErrors).length) setSecErrors(validateSecretary(updated));
  };

  const resetDirForm = () => {
    setDirForm(EMPTY_DIRECTOR);
    setEditingDirId(null);
    setDirErrors({});
  };

  const handleSaveDirector = async (e) => {
    e.preventDefault();
    const errs = validateDirectorItem(dirForm, directors, editingDirId);
    if (Object.keys(errs).length > 0) {
      setDirErrors(errs);
      addFlash('Please complete the required director fields.', 'error');
      return;
    }
    if (editingDirId) {
      await editDirector(editingDirId, { ...dirForm, idOrPassport: normalizeNic(dirForm.idOrPassport), email: dirForm.email.trim() });
    } else {
      await addDirector({ ...dirForm, idOrPassport: normalizeNic(dirForm.idOrPassport), email: dirForm.email.trim() });
    }
    resetDirForm();
  };

  const handleEditDirector = (dir) => {
    setEditingDirId(dir.id);
    setDirForm({
      fullName: dir.fullName || '',
      designation: dir.designation || 'Director',
      idOrPassport: dir.idOrPassport || '',
      nationality: dir.nationality || '',
      appointmentDate: dir.appointmentDate || '',
      cessationDate: dir.cessationDate || '',
      email: dir.email || '',
      residentialAddress: dir.residentialAddress || '',
    });
    setDirErrors({});
  };

  const handleSaveSecretary = async (goNext) => {
    const errs = validateSecretary(secForm);
    if (Object.keys(errs).length > 0) {
      setSecErrors(errs);
      addFlash('Please complete the required Company Secretary fields.', 'error');
      return;
    }
    if (goNext && directors.length === 0) {
      addFlash('Add at least one director before continuing.', 'error');
      return;
    }
    await saveSecretary(secForm, { goNext });
  };

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <form className="glass reveal" onSubmit={handleSaveDirector} noValidate>
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <UserCheck size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>
                {editingDirId ? 'Edit Director' : 'Board of Directors'}
              </h3>
              <small>Stored in Firestore collection: directors</small>
            </div>
          </div>

          {editingDirId && (
            <button type="button" className="btn btn-sm" onClick={resetDirForm}>
              <X size={14} />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid g3">
          <div className={`field ${dirErrors.fullName ? 'has-error' : ''}`}>
            <label htmlFor="dirName">Full Name *</label>
            <input
              id="dirName"
              type="text"
              value={dirForm.fullName}
              onChange={handleDirChange('fullName')}
            />
            {dirErrors.fullName && <p className="err">{dirErrors.fullName}</p>}
          </div>

          <div className={`field ${dirErrors.designation ? 'has-error' : ''}`}>
            <label htmlFor="dirRole">Designation *</label>
            <select
              id="dirRole"
              value={dirForm.designation}
              onChange={handleDirChange('designation')}
            >
              {DESIGNATIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            {dirErrors.designation && <p className="err">{dirErrors.designation}</p>}
          </div>

          <div className={`field ${dirErrors.idOrPassport ? 'has-error' : ''}`}>
            <label htmlFor="dirId">NIC / Passport No. *</label>
            <input
              id="dirId"
              type="text"
              value={dirForm.idOrPassport}
              onChange={handleDirChange('idOrPassport')}
            />
            {dirErrors.idOrPassport && <p className="err">{dirErrors.idOrPassport}</p>}
          </div>

          <div className={`field ${dirErrors.nationality ? 'has-error' : ''}`}>
            <label htmlFor="dirNat">Nationality *</label>
            <input
              id="dirNat"
              type="text"
              value={dirForm.nationality}
              onChange={handleDirChange('nationality')}
            />
            {dirErrors.nationality && <p className="err">{dirErrors.nationality}</p>}
          </div>

          <div className={`field ${dirErrors.appointmentDate ? 'has-error' : ''}`}>
            <label htmlFor="dirAppDate">Appointment Date *</label>
            <input
              id="dirAppDate"
              type="date"
              value={dirForm.appointmentDate}
              onChange={handleDirChange('appointmentDate')}
            />
            {dirErrors.appointmentDate && <p className="err">{dirErrors.appointmentDate}</p>}
          </div>

          <div className="field">
            <label htmlFor="dirCessDate">Cessation Date (if resigned)</label>
            <input
              id="dirCessDate"
              type="date"
              value={dirForm.cessationDate}
              onChange={handleDirChange('cessationDate')}
            />
          </div>

          <div className={`field ${dirErrors.email ? 'has-error' : ''}`}>
            <label htmlFor="dirEmail">Email</label>
            <input
              id="dirEmail"
              type="email"
              value={dirForm.email}
              onChange={handleDirChange('email')}
            />
            {dirErrors.email && <p className="err">{dirErrors.email}</p>}
          </div>

          <div className={`field field-span-2 ${dirErrors.residentialAddress ? 'has-error' : ''}`}>
            <label htmlFor="dirAddr">Residential Address *</label>
            <textarea
              id="dirAddr"
              rows={2}
              value={dirForm.residentialAddress}
              onChange={handleDirChange('residentialAddress')}
            />
            {dirErrors.residentialAddress && <p className="err">{dirErrors.residentialAddress}</p>}
          </div>
        </div>

        <button type="submit" className="btn btn-green" disabled={saving}>
          {saving ? <span className="spinner" /> : <Plus size={16} />}
          {editingDirId ? 'Update Director' : 'Add Director'}
        </button>

        <hr className="section-divider" />

        {directors.length === 0 ? (
          <div className="empty-box">
            <h3>No Directors Added</h3>
            <p style={{ margin: 0 }}>Add the company&apos;s active directors above.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Director Name</th>
                  <th>Designation</th>
                  <th>ID / Passport</th>
                  <th>Nationality</th>
                  <th>Appointed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {directors.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.fullName}</strong>
                    </td>
                    <td>
                      <span className="badge gold">{d.designation}</span>
                    </td>
                    <td>{d.idOrPassport}</td>
                    <td>{d.nationality}</td>
                    <td>{d.appointmentDate}</td>
                    <td>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleEditDirector(d)}
                          disabled={saving}
                        >
                          <Edit3 size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => removeDirector(d.id)}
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
      </form>

      <form
        className="glass reveal"
        onSubmit={(e) => {
          e.preventDefault();
          handleSaveSecretary(true);
        }}
        noValidate
      >
        <div className="row" style={{ gap: '.65rem', marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}>
            <Briefcase size={20} />
          </span>
          <div>
            <h3 style={{ margin: 0 }}>Company Secretary Details</h3>
            <small>Stored in Firestore collection: secretaries</small>
          </div>
        </div>

        <div className="grid g3">
          <div className={`field ${secErrors.fullName ? 'has-error' : ''}`}>
            <label htmlFor="secName">Secretary Name / Firm *</label>
            <input
              id="secName"
              type="text"
              value={secForm.fullName}
              onChange={handleSecChange('fullName')}
            />
            {secErrors.fullName && <p className="err">{secErrors.fullName}</p>}
          </div>

          <div className={`field ${secErrors.secretaryType ? 'has-error' : ''}`}>
            <label htmlFor="secType">Secretary Type *</label>
            <select
              id="secType"
              value={secForm.secretaryType}
              onChange={handleSecChange('secretaryType')}
            >
              <option value="Individual">Qualified Individual</option>
              <option value="Corporate Secretarial Firm">Corporate Secretarial Firm</option>
            </select>
            {secErrors.secretaryType && <p className="err">{secErrors.secretaryType}</p>}
          </div>

          <div className={`field ${secErrors.qualificationOrRegNo ? 'has-error' : ''}`}>
            <label htmlFor="secReg">Registration / Membership No. *</label>
            <input
              id="secReg"
              type="text"
              value={secForm.qualificationOrRegNo}
              onChange={handleSecChange('qualificationOrRegNo')}
            />
            {secErrors.qualificationOrRegNo && (
              <p className="err">{secErrors.qualificationOrRegNo}</p>
            )}
          </div>

          <div className={`field ${secErrors.appointmentDate ? 'has-error' : ''}`}>
            <label htmlFor="secDate">Appointment Date *</label>
            <input
              id="secDate"
              type="date"
              value={secForm.appointmentDate}
              onChange={handleSecChange('appointmentDate')}
            />
            {secErrors.appointmentDate && <p className="err">{secErrors.appointmentDate}</p>}
          </div>

          <div className={`field ${secErrors.email ? 'has-error' : ''}`}>
            <label htmlFor="secEmail">Email</label>
            <input
              id="secEmail"
              type="email"
              value={secForm.email}
              onChange={handleSecChange('email')}
            />
            {secErrors.email && <p className="err">{secErrors.email}</p>}
          </div>

          <div className={`field ${secErrors.phone ? 'has-error' : ''}`}>
            <label htmlFor="secPhone">Mobile Phone</label>
            <input
              id="secPhone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={secForm.phone}
              onChange={handleSecChange('phone')}
              placeholder="0771234567"
            />
            {secErrors.phone && <p className="err">{secErrors.phone}</p>}
          </div>

          <div className={`field field-span-2 ${secErrors.address ? 'has-error' : ''}`}>
            <label htmlFor="secAddr">Business / Registered Address *</label>
            <textarea
              id="secAddr"
              rows={2}
              value={secForm.address}
              onChange={handleSecChange('address')}
            />
            {secErrors.address && <p className="err">{secErrors.address}</p>}
          </div>
        </div>

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => handleSaveSecretary(false)}
          continueType="submit"
          continueLabel="Save & Continue to Auditor & Accounting"
        />
      </form>
    </div>
  );
}
