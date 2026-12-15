import React, { useState, useEffect } from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { validateAuditorAccounting } from '../utils/validation';
import ModuleFooter from '../components/common/ModuleFooter';

const EMPTY_AUDITOR = {
  auditorExempt: false,
  exemptionReason: '',
  firmName: '',
  registrationNumber: '',
  leadPartner: '',
  appointmentDate: '',
  email: '',
  phone: '',
  officeAddress: '',
};

const EMPTY_ACCOUNTING = {
  recordsLocation: '',
  accountingPeriodStart: '',
  accountingPeriodEnd: '',
  accountingFramework: 'IFRS',
  custodianName: '',
  electronicRecordsSystem: '',
  notes: '',
};

export default function AuditorAccountingModule() {
  const {
    bundle,
    applicationId,
    saving,
    saveAuditorAndAccounting,
    prevStep,
    addFlash,
  } = useForm15();

  const [auditor, setAuditor] = useState(EMPTY_AUDITOR);
  const [accounting, setAccounting] = useState(EMPTY_ACCOUNTING);
  const [auditorErrors, setAuditorErrors] = useState({});
  const [accountingErrors, setAccountingErrors] = useState({});

  useEffect(() => {
    setAuditor(bundle.auditor ? { ...EMPTY_AUDITOR, ...bundle.auditor } : EMPTY_AUDITOR);
    setAccounting(
      bundle.accountingRecord
        ? { ...EMPTY_ACCOUNTING, ...bundle.accountingRecord }
        : EMPTY_ACCOUNTING
    );
    setAuditorErrors({});
    setAccountingErrors({});
  }, [bundle.auditor, bundle.accountingRecord, applicationId]);

  const handleAudChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    const updated = { ...auditor, [field]: val };
    setAuditor(updated);
    if (Object.keys(auditorErrors).length) {
      setAuditorErrors(validateAuditorAccounting(updated, accounting).auditorErrors);
    }
  };

  const handleAccChange = (field) => (e) => {
    const val = e.target.value;
    const updated = { ...accounting, [field]: val };
    setAccounting(updated);
    if (Object.keys(accountingErrors).length) {
      setAccountingErrors(validateAuditorAccounting(auditor, updated).accountingErrors);
    }
  };

  const handleSave = async (goNext) => {
    const { auditorErrors: audErrs, accountingErrors: accErrs } = validateAuditorAccounting(
      auditor,
      accounting
    );
    if (Object.keys(audErrs).length > 0 || Object.keys(accErrs).length > 0) {
      setAuditorErrors(audErrs);
      setAccountingErrors(accErrs);
      addFlash('Please fix the highlighted Auditor & Accounting fields.', 'error');
      return;
    }
    await saveAuditorAndAccounting(auditor, accounting, { goNext });
  };

  return (
    <form
      className="grid"
      style={{ gap: '1.3rem' }}
      onSubmit={(e) => {
        e.preventDefault();
        handleSave(true);
      }}
      noValidate
    >
      <div className="glass reveal">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.65rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}>
              <ShieldCheck size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0 }}>External Auditor Details</h3>
              <small>Stored in Firestore collection: auditors</small>
            </div>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(auditor.auditorExempt)}
              onChange={handleAudChange('auditorExempt')}
            />
            <span>Company qualifies for audit exemption</span>
          </label>
        </div>

        {auditor.auditorExempt ? (
          <div className={`field ${auditorErrors.exemptionReason ? 'has-error' : ''}`}>
            <label htmlFor="exemptionReason">Statutory Audit Exemption Basis *</label>
            <textarea
              id="exemptionReason"
              rows={3}
              value={auditor.exemptionReason}
              onChange={handleAudChange('exemptionReason')}
              placeholder="Specify statutory provision or small-company threshold qualification"
            />
            {auditorErrors.exemptionReason && (
              <p className="err">{auditorErrors.exemptionReason}</p>
            )}
          </div>
        ) : (
          <div className="grid g3">
            <div className={`field ${auditorErrors.firmName ? 'has-error' : ''}`}>
              <label htmlFor="audFirm">Auditor / Audit Firm Name *</label>
              <input
                id="audFirm"
                type="text"
                value={auditor.firmName}
                onChange={handleAudChange('firmName')}
              />
              {auditorErrors.firmName && <p className="err">{auditorErrors.firmName}</p>}
            </div>

            <div className={`field ${auditorErrors.registrationNumber ? 'has-error' : ''}`}>
              <label htmlFor="audReg">Practice / License Number *</label>
              <input
                id="audReg"
                type="text"
                value={auditor.registrationNumber}
                onChange={handleAudChange('registrationNumber')}
              />
              {auditorErrors.registrationNumber && (
                <p className="err">{auditorErrors.registrationNumber}</p>
              )}
            </div>

            <div className={`field ${auditorErrors.leadPartner ? 'has-error' : ''}`}>
              <label htmlFor="audPartner">Lead Engagement Partner *</label>
              <input
                id="audPartner"
                type="text"
                value={auditor.leadPartner}
                onChange={handleAudChange('leadPartner')}
              />
              {auditorErrors.leadPartner && <p className="err">{auditorErrors.leadPartner}</p>}
            </div>

            <div className={`field ${auditorErrors.appointmentDate ? 'has-error' : ''}`}>
              <label htmlFor="audDate">Appointment Date *</label>
              <input
                id="audDate"
                type="date"
                value={auditor.appointmentDate}
                onChange={handleAudChange('appointmentDate')}
              />
              {auditorErrors.appointmentDate && (
                <p className="err">{auditorErrors.appointmentDate}</p>
              )}
            </div>

            <div className={`field ${auditorErrors.email ? 'has-error' : ''}`}>
              <label htmlFor="audEmail">Auditor Email</label>
              <input
                id="audEmail"
                type="email"
                value={auditor.email}
                onChange={handleAudChange('email')}
              />
              {auditorErrors.email && <p className="err">{auditorErrors.email}</p>}
            </div>

            <div className={`field ${auditorErrors.phone ? 'has-error' : ''}`}>
              <label htmlFor="audPhone">Auditor Phone</label>
              <input
                id="audPhone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={auditor.phone}
                onChange={handleAudChange('phone')}
                placeholder="0771234567"
              />
              {auditorErrors.phone && <p className="err">{auditorErrors.phone}</p>}
            </div>

            <div className={`field field-span-2 ${auditorErrors.officeAddress ? 'has-error' : ''}`}>
              <label htmlFor="audAddr">Auditor Office Address *</label>
              <textarea
                id="audAddr"
                rows={2}
                value={auditor.officeAddress}
                onChange={handleAudChange('officeAddress')}
              />
              {auditorErrors.officeAddress && (
                <p className="err">{auditorErrors.officeAddress}</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="glass reveal">
        <div className="row" style={{ gap: '.65rem', marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}>
            <BookOpen size={20} />
          </span>
          <div>
            <h3 style={{ margin: 0 }}>Accounting Records &amp; Financial Period</h3>
            <small>Stored in Firestore collection: accountingRecords</small>
          </div>
        </div>

        <div className="grid g3">
          <div className={`field ${accountingErrors.accountingPeriodStart ? 'has-error' : ''}`}>
            <label htmlFor="accStart">Accounting Period Start *</label>
            <input
              id="accStart"
              type="date"
              value={accounting.accountingPeriodStart}
              onChange={handleAccChange('accountingPeriodStart')}
            />
            {accountingErrors.accountingPeriodStart && (
              <p className="err">{accountingErrors.accountingPeriodStart}</p>
            )}
          </div>

          <div className={`field ${accountingErrors.accountingPeriodEnd ? 'has-error' : ''}`}>
            <label htmlFor="accEnd">Accounting Period End *</label>
            <input
              id="accEnd"
              type="date"
              value={accounting.accountingPeriodEnd}
              onChange={handleAccChange('accountingPeriodEnd')}
            />
            {accountingErrors.accountingPeriodEnd && (
              <p className="err">{accountingErrors.accountingPeriodEnd}</p>
            )}
          </div>

          <div className={`field ${accountingErrors.accountingFramework ? 'has-error' : ''}`}>
            <label htmlFor="accFw">Reporting Framework *</label>
            <select
              id="accFw"
              value={accounting.accountingFramework}
              onChange={handleAccChange('accountingFramework')}
            >
              <option value="IFRS">IFRS (Full Standards)</option>
              <option value="IFRS for SMEs">IFRS for SMEs</option>
              <option value="National GAAP">National GAAP</option>
              <option value="Cash Basis">Cash Basis</option>
            </select>
            {accountingErrors.accountingFramework && (
              <p className="err">{accountingErrors.accountingFramework}</p>
            )}
          </div>

          <div className={`field ${accountingErrors.custodianName ? 'has-error' : ''}`}>
            <label htmlFor="accCustodian">Records Custodian Name *</label>
            <input
              id="accCustodian"
              type="text"
              value={accounting.custodianName}
              onChange={handleAccChange('custodianName')}
              placeholder="Officer or accountant maintaining books"
            />
            {accountingErrors.custodianName && (
              <p className="err">{accountingErrors.custodianName}</p>
            )}
          </div>

          <div className="field field-span-2">
            <label htmlFor="accSys">Electronic Accounting System / Cloud Ledger</label>
            <input
              id="accSys"
              type="text"
              value={accounting.electronicRecordsSystem}
              onChange={handleAccChange('electronicRecordsSystem')}
              placeholder="Optional software / archive system details"
            />
          </div>

          <div className={`field field-span-2 ${accountingErrors.recordsLocation ? 'has-error' : ''}`}>
            <label htmlFor="accLoc">Physical Location Where Accounting Records Are Kept *</label>
            <textarea
              id="accLoc"
              rows={2}
              value={accounting.recordsLocation}
              onChange={handleAccChange('recordsLocation')}
              placeholder="Registered office or alternative approved location"
            />
            {accountingErrors.recordsLocation && (
              <p className="err">{accountingErrors.recordsLocation}</p>
            )}
          </div>

          <div className="field field-span-2">
            <label htmlFor="accNotes">Additional Accounting Notes</label>
            <textarea
              id="accNotes"
              rows={2}
              value={accounting.notes}
              onChange={handleAccChange('notes')}
            />
          </div>
        </div>

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => handleSave(false)}
          continueType="submit"
          continueLabel="Save & Continue to AGM Details"
        />
      </div>
    </form>
  );
}
