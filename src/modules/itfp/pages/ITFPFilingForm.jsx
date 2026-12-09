import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import StepIndicator from '../components/StepIndicator.jsx';
import Toast from '../components/Toast.jsx';
import { ASSESSMENT_YEARS, FILING_STEPS, LOCKED_STATUSES, ROLES } from '../constants/itfpConstants.js';
import { useITFPUser } from '../context/ITFPUserContext.jsx';
import Step1Customer from '../forms/Step1Customer.jsx';
import Step2Employment from '../forms/Step2Employment.jsx';
import Step3Income from '../forms/Step3Income.jsx';
import Step4Deductions from '../forms/Step4Deductions.jsx';
import Step5TaxCalculation from '../forms/Step5TaxCalculation.jsx';
import Step6Documents from '../forms/Step6Documents.jsx';
import Step7Review from '../forms/Step7Review.jsx';
import { useDebouncedAutoSave } from '../hooks/useDebouncedAutoSave.js';
import {
  addStaffNote,
  completeFiling,
  createFiling,
  deleteDocument,
  findDuplicateFiling,
  getFiling,
  getSystemSettings,
  getTaxRules,
  listDocuments,
  listFilingsByTin,
  listStaffNotes,
  markFilingFiled,
  unlockFiling,
  updateFiling,
  uploadDocument,
} from '../services/firestoreService.js';
import { calculateTax } from '../utils/taxCalculator.js';
import {
  emptyEmployer,
  sumEmployerIncome,
  toNumber,
  validateNIC,
  validateStep,
  validateTIN,
} from '../utils/validation.js';

function initialFormState(defaultAy) {
  return {
    fullName: '',
    nic: '',
    tin: '',
    phone: '',
    email: '',
    address: '',
    maritalStatus: 'Single',
    assessmentYear: defaultAy || ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1],
    employers: [emptyEmployer()],
    otherDeductions: '',
    otherAssessable: '',
    apit: '',
    credits: '',
    status: 'Draft',
    filingReferenceNumber: '',
    _persisted: false,
  };
}

function normalizeLoadedFiling(f) {
  const employers =
    Array.isArray(f.employers) && f.employers.length > 0
      ? f.employers
      : [
          {
            ...emptyEmployer(),
            employerName: f.employerName || '',
            employerTIN: f.employerTIN || '',
            designation: f.designation || '',
            employmentPeriod: f.employmentPeriod || 'Full Year',
            startDate: f.startDate || '',
            endDate: f.endDate || '',
            epfNumber: f.epfNumber || '',
            basic: f.basic ?? '',
            transport: f.transport ?? '',
            attendance: f.attendance ?? '',
            otherAllow: f.otherAllow ?? '',
            bonus: f.bonus ?? '',
            incentives: f.incentives ?? '',
            otherIncome: f.otherIncome ?? '',
            employeeEPF: f.employeeEPF ?? '',
            employerETF: f.employerETF ?? '',
          },
        ];

  return {
    ...initialFormState(f.assessmentYear),
    ...f,
    employers,
    _persisted: true,
  };
}

export default function ITFPFilingForm() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { uid, name, role } = useITFPUser();
  const actor = { uid, name, role };
  const isAdmin = role === ROLES.ADMIN;

  const queryParams = new URLSearchParams(location.search);
  const prefillTin = queryParams.get('tin') || '';
  const prefillAy = queryParams.get('ay') || '';

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => initialFormState(prefillAy));
  const [filingId, setFilingId] = useState(id || null);
  const [errors, setErrors] = useState({});
  const [duplicateFiling, setDuplicateFiling] = useState(null);
  const [docs, setDocs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [taxRules, setTaxRules] = useState(null);
  const [settings, setSettings] = useState({ maxFileSize: 5 * 1024 * 1024, t10Mandatory: true });
  const [loading, setLoading] = useState(Boolean(id));
  const [toast, setToast] = useState(null);

  const locked = LOCKED_STATUSES.includes(form.status);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(Boolean(id));
      try {
        const sys = await getSystemSettings();
        if (cancelled) return;
        setSettings(sys);

        if (id) {
          const loaded = await getFiling(id);
          if (cancelled) return;
          if (loaded) {
            setForm(normalizeLoadedFiling(loaded));
            setFilingId(id);
            const [dRows, nRows] = await Promise.all([listDocuments(id), listStaffNotes(id)]);
            if (!cancelled) {
              setDocs(dRows);
              setNotes(nRows);
            }
          }
        } else {
          const base = initialFormState(prefillAy);
          if (prefillTin) {
            const history = await listFilingsByTin(prefillTin);
            if (history.length && !cancelled) {
              const latest = history[0];
              base.fullName = latest.fullName || '';
              base.nic = latest.nic || '';
              base.tin = latest.tin || prefillTin;
              base.phone = latest.phone || '';
              base.email = latest.email || '';
              base.address = latest.address || '';
              base.maritalStatus = latest.maritalStatus || 'Single';
            }
          }
          if (!cancelled) {
            setForm(base);
            setFilingId(null);
            setDocs([]);
            setNotes([]);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, prefillTin, prefillAy]);

  useEffect(() => {
    let cancelled = false;
    getTaxRules(form.assessmentYear).then((r) => {
      if (!cancelled) setTaxRules(r);
    });
    return () => { cancelled = true; };
  }, [form.assessmentYear]);

  // Live duplicate check before creation
  useEffect(() => {
    if (filingId || locked) {
      setDuplicateFiling(null);
      return;
    }
    const tinRes = validateTIN(form.tin, settings?.tinPattern);
    if (!tinRes.valid || !form.assessmentYear) {
      setDuplicateFiling(null);
      return;
    }
    let cancelled = false;
    findDuplicateFiling(tinRes.normalized, form.assessmentYear).then((dup) => {
      if (!cancelled) setDuplicateFiling(dup);
    });
    return () => { cancelled = true; };
  }, [form.tin, form.assessmentYear, filingId, locked, settings?.tinPattern]);

  const totalGross = useMemo(
    () => form.employers.reduce((sum, emp) => sum + sumEmployerIncome(emp), 0),
    [form.employers]
  );

  const totalEmployeeEPF = useMemo(
    () => form.employers.reduce((sum, emp) => sum + toNumber(emp.employeeEPF), 0),
    [form.employers]
  );

  const totalEmployerETF = useMemo(
    () => form.employers.reduce((sum, emp) => sum + toNumber(emp.employerETF), 0),
    [form.employers]
  );

  const calc = useMemo(
    () =>
      calculateTax(
        {
          assessmentYear: form.assessmentYear,
          totalGross,
          otherAssessable: toNumber(form.otherAssessable),
          employeeEPF: totalEmployeeEPF,
          employerETF: totalEmployerETF,
          otherDeductions: toNumber(form.otherDeductions),
          apit: toNumber(form.apit),
          credits: toNumber(form.credits),
        },
        taxRules
      ),
    [form.assessmentYear, totalGross, form.otherAssessable, totalEmployeeEPF, totalEmployerETF, form.otherDeductions, form.apit, form.credits, taxRules]
  );

  const buildPayload = (statusOverride) => {
    const { _persisted, ...cleanForm } = form;
    return {
      ...cleanForm,
      employerName: form.employers[0]?.employerName || '',
      totalGross: calc.totalGross,
      totalAssessable: calc.totalAssessable,
      employeeEPF: calc.employeeEPF,
      employerETF: calc.employerETF,
      taxableIncome: calc.taxableIncome,
      taxPayable: calc.taxPayable,
      balanceTax: calc.finalBalance,
      refundAmount: calc.refund,
      apit: calc.apit,
      credits: calc.credits,
      taxCalculation: calc,
      status: statusOverride || form.status,
    };
  };

  const canAutoCreate = () => {
    if (!form.fullName.trim()) return false;
    if (!validateNIC(form.nic).valid) return false;
    if (!validateTIN(form.tin, settings?.tinPattern).valid) return false;
    if (duplicateFiling) return false;
    return true;
  };

  const persistFiling = async (statusOverride) => {
    if (locked) return false;
    const payload = buildPayload(statusOverride);

    if (!filingId) {
      if (!canAutoCreate()) return false;
      try {
        const newId = await createFiling(payload, actor);
        setFilingId(newId);
        setForm((prev) => ({ ...prev, _persisted: true, status: payload.status }));
        navigate(`/itfp/filings/${newId}`, { replace: true });
        return true;
      } catch (err) {
        if (err?.code === 'DUPLICATE_FILING' && err.existingFilingId) {
          const existing = await getFiling(err.existingFilingId);
          setDuplicateFiling(existing);
          setToast({ type: 'error', message: err.message });
          return false;
        }
        throw err;
      }
    } else {
      await updateFiling(filingId, payload, actor);
      if (statusOverride) {
        setForm((prev) => ({ ...prev, status: statusOverride }));
      }
      return true;
    }
  };

  const watchKey = useMemo(
    () =>
      JSON.stringify({
        fullName: form.fullName,
        nic: form.nic,
        tin: form.tin,
        phone: form.phone,
        email: form.email,
        address: form.address,
        maritalStatus: form.maritalStatus,
        assessmentYear: form.assessmentYear,
        employers: form.employers,
        otherDeductions: form.otherDeductions,
        otherAssessable: form.otherAssessable,
        apit: form.apit,
        credits: form.credits,
      }),
    [form]
  );

  const { saveState, setSaveState, markSynced } = useDebouncedAutoSave({
    enabled: !loading && !locked && canAutoCreate(),
    watchKey,
    onSave: () => persistFiling(),
  });

  const handleFieldChange = (field, value) => {
    if (locked) return;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleEmployerChange = (idx, field, value) => {
    if (locked) return;
    setForm((prev) => {
      const next = [...prev.employers];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, employers: next };
    });
  };

  const addEmployer = () => {
    if (locked) return;
    setForm((prev) => ({ ...prev, employers: [...prev.employers, emptyEmployer()] }));
  };

  const removeEmployer = (idx) => {
    if (locked || form.employers.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      employers: prev.employers.filter((_, i) => i !== idx),
    }));
  };

  const handleManualSave = async (statusOverride) => {
    if (locked) return;
    const stepErrs = validateStep(0, form, docs, settings, taxRules);
    if (Object.keys(stepErrs).length) {
      setErrors(stepErrs);
      setStep(0);
      setToast({ type: 'error', message: 'Complete required Customer details (Name, NIC, TIN) before saving.' });
      return;
    }
    setSaveState('saving');
    try {
      const ok = await persistFiling(statusOverride);
      if (ok) {
        markSynced();
        setToast({ type: 'success', message: statusOverride ? `Saved as ${statusOverride}.` : 'Filing saved successfully.' });
      } else {
        setSaveState('idle');
      }
    } catch (err) {
      setSaveState('error');
      setToast({ type: 'error', message: err?.message || 'Save failed.' });
    }
  };

  const handleComplete = async () => {
    const t10Required = settings?.t10Mandatory !== false;
    if (t10Required && !docs.some((d) => d.category === 'T10')) {
      setToast({ type: 'error', message: 'T10 Certificate is required before completing this filing.' });
      return;
    }
    if (!calc.verified) {
      setToast({ type: 'error', message: `Tax rules for ${form.assessmentYear} must be verified by an Admin before completion.` });
      return;
    }
    if (!filingId) {
      const ok = await persistFiling('In Progress');
      if (!ok) return;
    }
    const payload = buildPayload('Completed');
    await completeFiling(filingId, payload, actor);
    setForm((prev) => ({ ...prev, status: 'Completed', _persisted: true }));
    setToast({ type: 'success', message: 'Filing completed and locked.' });
  };

  const handleMarkFiled = async (refNumber) => {
    if (!filingId) return;
    await markFilingFiled(filingId, refNumber, buildPayload('Filed'), actor);
    setForm((prev) => ({ ...prev, status: 'Filed', filingReferenceNumber: refNumber }));
    setToast({ type: 'success', message: 'Filing marked as Filed.' });
  };

  const handleAdminUnlock = async (reason) => {
    if (!filingId || !isAdmin) return;
    await unlockFiling(filingId, reason, buildPayload('In Progress'), actor);
    setForm((prev) => ({ ...prev, status: 'In Progress' }));
    setToast({ type: 'success', message: 'Filing unlocked by Admin for correction.' });
  };

  const handleUploadDoc = async (file, category, employerLabel) => {
    const uploaded = await uploadDocument(filingId, file, category, actor, employerLabel);
    setDocs((prev) => [uploaded, ...prev]);
    setToast({ type: 'success', message: `${file.name} uploaded.` });
  };

  const handleDeleteDoc = async (docItem) => {
    await deleteDocument(docItem.id, docItem.path, actor, filingId);
    setDocs((prev) => prev.filter((d) => d.id !== docItem.id));
    setToast({ type: 'success', message: 'Document deleted.' });
  };

  const handleAddNote = async (text) => {
    if (!filingId) {
      setToast({ type: 'error', message: 'Save the filing first before adding remarks.' });
      return;
    }
    await addStaffNote(filingId, text, actor);
    setNotes(await listStaffNotes(filingId));
    setToast({ type: 'success', message: 'Staff remark added.' });
  };

  const nextStep = () => {
    const stepErrs = validateStep(step, form, docs, settings, taxRules);
    setErrors(stepErrs);
    if (Object.keys(stepErrs).length > 0 && step < 5) {
      setToast({ type: 'error', message: 'Please fix the highlighted validation errors.' });
      return;
    }
    setStep((s) => Math.min(FILING_STEPS.length - 1, s + 1));
  };

  const prevStep = () => {
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  };

  if (loading) {
    return <div className="itfp-card">Loading ITFP filing...</div>;
  }

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>{filingId ? `ITFP Filing — ${form.fullName || filingId}` : 'New ITFP Annual Tax Filing'}</h2>
          <p>
            Assessment Year {form.assessmentYear} ·{' '}
            {saveState === 'saving' && <span style={{ color: '#22D3EE' }}>Saving...</span>}
            {saveState === 'saved' && <span style={{ color: '#10B981' }}>Saved successfully</span>}
            {saveState === 'error' && <span style={{ color: '#F87171' }}>Save failed</span>}
            {saveState === 'idle' && <span>Auto-save active once Customer Name, NIC &amp; TIN are valid</span>}
          </p>
        </div>

        {!locked && (
          <button type="button" className="itfp-btn itfp-btn-gold" onClick={() => handleManualSave()}>
            <Save size={14} /> Save Draft
          </button>
        )}
      </div>

      <StepIndicator
        steps={FILING_STEPS}
        current={step}
        onStepClick={(idx) => {
          setErrors({});
          setStep(idx);
        }}
        locked={false}
      />

      {step === 0 && (
        <Step1Customer
          form={form}
          errors={errors}
          locked={locked}
          duplicateFiling={duplicateFiling}
          onChange={handleFieldChange}
          onOpenDuplicate={(dupId) => navigate(`/itfp/filings/${dupId}`)}
        />
      )}

      {step === 1 && (
        <Step2Employment
          employers={form.employers}
          errors={errors}
          locked={locked}
          onAddEmployer={addEmployer}
          onRemoveEmployer={removeEmployer}
          onChangeEmployer={handleEmployerChange}
        />
      )}

      {step === 2 && (
        <Step3Income
          employers={form.employers}
          totalGross={totalGross}
          errors={errors}
          locked={locked}
          onChangeEmployer={handleEmployerChange}
        />
      )}

      {step === 3 && (
        <Step4Deductions
          form={form}
          employers={form.employers}
          calc={calc}
          errors={errors}
          locked={locked}
          onChange={handleFieldChange}
          onChangeEmployer={handleEmployerChange}
        />
      )}

      {step === 4 && (
        <Step5TaxCalculation
          form={form}
          calc={calc}
          errors={errors}
          locked={locked}
          onChange={handleFieldChange}
        />
      )}

      {step === 5 && (
        <Step6Documents
          filingId={filingId}
          docs={docs}
          employers={form.employers}
          locked={locked}
          settings={settings}
          onUpload={handleUploadDoc}
          onDelete={handleDeleteDoc}
          onSaveDraftFirst={() => handleManualSave()}
        />
      )}

      {step === 6 && (
        <Step7Review
          form={form}
          employers={form.employers}
          calc={calc}
          docs={docs}
          notes={notes}
          locked={locked}
          isAdmin={isAdmin}
          t10Present={docs.some((d) => d.category === 'T10')}
          t10Mandatory={settings?.t10Mandatory !== false}
          onSaveStatus={(st) => handleManualSave(st)}
          onComplete={handleComplete}
          onMarkFiled={handleMarkFiled}
          onAdminUnlock={handleAdminUnlock}
          onAddNote={handleAddNote}
        />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
        <button type="button" className="itfp-btn" onClick={prevStep} disabled={step === 0}>
          <ArrowLeft size={14} /> Previous Step
        </button>
        {step < FILING_STEPS.length - 1 && (
          <button type="button" className="itfp-btn itfp-btn-gold" onClick={nextStep}>
            Next Step <ArrowRight size={14} />
          </button>
        )}
      </div>

      <Toast toast={toast} onClear={() => setToast(null)} />
    </div>
  );
}
