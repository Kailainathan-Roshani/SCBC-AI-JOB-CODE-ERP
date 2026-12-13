import React, { useState, useEffect } from 'react';
import { CalendarDays } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { validateAgmDetails } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_AGM = {
  agmStatus: 'Held',
  agmDate: '',
  agmVenue: '',
  chairperson: '',
  quorumPresent: '',
  resolutionDate: '',
  statutoryBasis: '',
  financialStatementsApproved: true,
  dividendDeclared: 'No dividend declared',
  resolutionsSummary: '',
};

export default function AgmDetailsModule() {
  const { bundle, applicationId, saving, saveAgmDetails, prevStep, addFlash } = useForm15();

  const [form, setForm] = useState(EMPTY_AGM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (bundle.agmDetail) {
      setForm({ ...EMPTY_AGM, ...bundle.agmDetail });
    } else {
      setForm(EMPTY_AGM);
    }
    setErrors({});
  }, [bundle.agmDetail, applicationId]);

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
    const errs = validateAgmDetails(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      addFlash('Please fix the highlighted AGM details.', 'error');
      return;
    }
    await saveAgmDetails(form, { goNext });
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
          <CalendarDays size={20} />
        </span>
        <div>
          <h3 style={{ margin: 0 }}>Annual General Meeting (AGM) Particulars</h3>
          <small>Stored in Firestore collection: agmDetails</small>
        </div>
      </div>

      <div className="grid g2">
        <div className={`field ${errors.agmStatus ? 'has-error' : ''}`}>
          <label htmlFor="agmStatus">AGM Compliance Mode *</label>
          <select id="agmStatus" value={form.agmStatus} onChange={handleChange('agmStatus')}>
            <option value="Held">AGM Held in Meeting</option>
            <option value="Written Resolution">Passed by Written Resolution</option>
            <option value="Dispensed / Exempt">AGM Dispensed / Exempt</option>
          </select>
          {errors.agmStatus && <p className="err">{errors.agmStatus}</p>}
        </div>

        <div className="field">
          <label htmlFor="agmDividend">Dividend Declaration Status</label>
          <input
            id="agmDividend"
            type="text"
            value={form.dividendDeclared}
            onChange={handleChange('dividendDeclared')}
          />
        </div>

        {form.agmStatus === 'Held' ? (
          <>
            <div className={`field ${errors.agmDate ? 'has-error' : ''}`}>
              <label htmlFor="agmDate">Date AGM Held *</label>
              <input
                id="agmDate"
                type="date"
                value={form.agmDate}
                onChange={handleChange('agmDate')}
              />
              {errors.agmDate && <p className="err">{errors.agmDate}</p>}
            </div>

            <div className={`field ${errors.agmVenue ? 'has-error' : ''}`}>
              <label htmlFor="agmVenue">Venue / Virtual Platform *</label>
              <input
                id="agmVenue"
                type="text"
                value={form.agmVenue}
                onChange={handleChange('agmVenue')}
                placeholder="Registered office or meeting link/location"
              />
              {errors.agmVenue && <p className="err">{errors.agmVenue}</p>}
            </div>

            <div className={`field ${errors.chairperson ? 'has-error' : ''}`}>
              <label htmlFor="agmChair">Chairperson Name *</label>
              <input
                id="agmChair"
                type="text"
                value={form.chairperson}
                onChange={handleChange('chairperson')}
              />
              {errors.chairperson && <p className="err">{errors.chairperson}</p>}
            </div>

            <div className={`field ${errors.quorumPresent ? 'has-error' : ''}`}>
              <label htmlFor="agmQuorum">Members / Proxies Present (Quorum) *</label>
              <input
                id="agmQuorum"
                type="text"
                value={form.quorumPresent}
                onChange={handleChange('quorumPresent')}
                placeholder="e.g. 3 members representing 100% voting shares"
              />
              {errors.quorumPresent && <p className="err">{errors.quorumPresent}</p>}
            </div>
          </>
        ) : (
          <>
            <div className={`field ${errors.resolutionDate ? 'has-error' : ''}`}>
              <label htmlFor="agmResDate">Resolution / Dispensation Date *</label>
              <input
                id="agmResDate"
                type="date"
                value={form.resolutionDate}
                onChange={handleChange('resolutionDate')}
              />
              {errors.resolutionDate && <p className="err">{errors.resolutionDate}</p>}
            </div>

            <div className={`field ${errors.statutoryBasis ? 'has-error' : ''}`}>
              <label htmlFor="agmBasis">Statutory Basis / Resolution Reference *</label>
              <input
                id="agmBasis"
                type="text"
                value={form.statutoryBasis}
                onChange={handleChange('statutoryBasis')}
                placeholder="e.g. Unanimous shareholders resolution"
              />
              {errors.statutoryBasis && <p className="err">{errors.statutoryBasis}</p>}
            </div>
          </>
        )}

        <div className="field field-span-2">
          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(form.financialStatementsApproved)}
              onChange={handleChange('financialStatementsApproved')}
            />
            <span>Annual Financial Statements and Directors&apos; Report were laid/circulated and approved</span>
          </label>
        </div>

        <div className="field field-span-2">
          <label htmlFor="agmResSummary">Summary of Ordinary &amp; Special Resolutions</label>
          <textarea
            id="agmResSummary"
            rows={3}
            value={form.resolutionsSummary}
            onChange={handleChange('resolutionsSummary')}
            placeholder="Record key resolutions passed (re-election of directors, auditor appointment, etc.)"
          />
        </div>
      </div>

      <ModuleFooter
        saving={saving}
        onPrev={prevStep}
        onSaveDraft={() => handleSave(false)}
        continueType="submit"
        continueLabel="Save & Continue to Beneficial Ownership"
      />
    </form>
  );
}
