import React, { useState, useEffect } from 'react';
import { FileSignature } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { validateDeclaration } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_DECLARATION = {
  declarantName: '',
  declarantRole: 'Director',
  declarantIdNumber: '',
  declarationDate: new Date().toISOString().slice(0, 10),
  signatureText: '',
  confirmedTrueAndCorrect: false,
  confirmedStatutoryCompliance: false,
  remarks: '',
};

export default function DeclarationModule() {
  const { bundle, applicationId, saving, saveDeclaration, prevStep, addFlash } = useForm15();

  const [form, setForm] = useState(EMPTY_DECLARATION);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (bundle.declaration) {
      setForm({ ...EMPTY_DECLARATION, ...bundle.declaration });
    } else {
      setForm({
        ...EMPTY_DECLARATION,
        declarationDate: new Date().toISOString().slice(0, 10),
      });
    }
    setErrors({});
  }, [bundle.declaration, applicationId]);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSave = async (goNext) => {
    const errs = validateDeclaration(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      addFlash('Please complete all required declaration fields and attestations.', 'error');
      return;
    }
    await saveDeclaration(
      {
        ...form,
        signatureText: form.signatureText?.trim() || form.declarantName.trim(),
      },
      { goNext }
    );
  };

  return (
    <form
      className="glass reveal"
      onSubmit={(e) => {
        e.preventDefault();
        handleSave(true);
      }}
      noValidate
    >
      <div className="row" style={{ gap: '.65rem', marginBottom: '1rem' }}>
        <span className="card-icon" style={{ marginBottom: 0 }}>
          <FileSignature size={20} />
        </span>
        <div>
          <h3 style={{ margin: 0 }}>Statutory Officer Declaration</h3>
          <small>Stored in Firestore collection: declarations</small>
        </div>
      </div>

      <div className="notice">
        I declare that the particulars contained in this Form 15 Annual Return, together with the
        registers and attachments, are accurate and complete as at the Annual Return Made-Up Date.
      </div>

      <div className="grid g2">
        <div className={`field ${errors.declarantName ? 'has-error' : ''}`}>
          <label htmlFor="decName">Declarant Full Name *</label>
          <input
            id="decName"
            type="text"
            value={form.declarantName}
            onChange={handleChange('declarantName')}
            placeholder="Authorized Director or Company Secretary"
          />
          {errors.declarantName && <p className="err">{errors.declarantName}</p>}
        </div>

        <div className={`field ${errors.declarantRole ? 'has-error' : ''}`}>
          <label htmlFor="decRole">Capacity / Designation *</label>
          <select
            id="decRole"
            value={form.declarantRole}
            onChange={handleChange('declarantRole')}
          >
            <option value="Director">Director</option>
            <option value="Company Secretary">Company Secretary</option>
            <option value="Managing Director">Managing Director</option>
          </select>
          {errors.declarantRole && <p className="err">{errors.declarantRole}</p>}
        </div>

        <div className={`field ${errors.declarantIdNumber ? 'has-error' : ''}`}>
          <label htmlFor="decId">NIC / Passport / License Number *</label>
          <input
            id="decId"
            type="text"
            value={form.declarantIdNumber}
            onChange={handleChange('declarantIdNumber')}
          />
          {errors.declarantIdNumber && <p className="err">{errors.declarantIdNumber}</p>}
        </div>

        <div className={`field ${errors.declarationDate ? 'has-error' : ''}`}>
          <label htmlFor="decDate">Date of Declaration *</label>
          <input
            id="decDate"
            type="date"
            value={form.declarationDate}
            onChange={handleChange('declarationDate')}
          />
          {errors.declarationDate && <p className="err">{errors.declarationDate}</p>}
        </div>

        <div className="field field-span-2">
          <label htmlFor="decSig">Electronic Signatory Name</label>
          <input
            id="decSig"
            type="text"
            value={form.signatureText}
            onChange={handleChange('signatureText')}
            placeholder="Typed full name serving as electronic signatory"
          />
        </div>

        <div className="field field-span-2">
          <label htmlFor="decRemarks">Additional Statutory Remarks</label>
          <textarea
            id="decRemarks"
            rows={2}
            value={form.remarks}
            onChange={handleChange('remarks')}
          />
        </div>
      </div>

      <div className="glass-sub" style={{ marginTop: '.6rem' }}>
        <strong>Mandatory Statutory Confirmations</strong>
        <ul className="checklist">
          <li>
            <label>
              <input
                type="checkbox"
                checked={Boolean(form.confirmedTrueAndCorrect)}
                onChange={handleChange('confirmedTrueAndCorrect')}
              />
              <span>
                I confirm that all company particulars, capital, shareholdings, officers, AGM,
                and beneficial ownership records in this Form 15 return are true, correct, and
                verified against the company&apos;s statutory registers.
              </span>
            </label>
            {errors.confirmedTrueAndCorrect && (
              <p className="err">{errors.confirmedTrueAndCorrect}</p>
            )}
          </li>
          <li>
            <label>
              <input
                type="checkbox"
                checked={Boolean(form.confirmedStatutoryCompliance)}
                onChange={handleChange('confirmedStatutoryCompliance')}
              />
              <span>
                I confirm that I am duly authorized by the Board of Directors to execute and
                record this Annual Return Form 15 filing.
              </span>
            </label>
            {errors.confirmedStatutoryCompliance && (
              <p className="err">{errors.confirmedStatutoryCompliance}</p>
            )}
          </li>
        </ul>
      </div>

      <ModuleFooter
        saving={saving}
        onPrev={prevStep}
        onSaveDraft={() => handleSave(false)}
        continueType="submit"
        continueLabel="Save & Proceed to Review & Submit"
      />
    </form>
  );
}
