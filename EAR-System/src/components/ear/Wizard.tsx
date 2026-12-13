import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiSave,
  FiSend,
} from 'react-icons/fi';
import { useEar } from '../../hooks/useEarReport';
import { EarDocumentMetadata, EarFormValues, EarReport } from '../../types/ear';
import {
  computeNetProfit,
  computeTotalEquity,
  createInitialFormValues,
  generateEarReference,
} from '../../utils/earHelpers';
import {
  validateAllForSubmit,
  validateForDraft,
  validateStep,
  WIZARD_STEPS,
} from '../../utils/earValidation';
import { StepChip } from '../form/StepChip';
import { WizardNavContext } from '../layout/WizardNav';
import { Badge } from '../ui/Badge';
import { Sections1to9 } from './Sections1to9';

interface WizardProps {
  existingReport?: EarReport | null;
  reportId?: string;
}

export const Wizard: React.FC<WizardProps> = ({ existingReport = null, reportId }) => {
  const navigate = useNavigate();
  const {
    masterData,
    saving,
    saveDraft,
    submitReport,
    saveDocumentMetadata,
    showFlash,
  } = useEar();

  // A sidebar click from another page opens the wizard on that section.
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState<number>(
    () => (location.state as { step?: number } | null)?.step ?? 0
  );
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [touched, setTouched] = useState<string[]>([]);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [submitMode, setSubmitMode] = useState<boolean>(false);
  const [generatingRef, setGeneratingRef] = useState<boolean>(false);

  const form = useForm<EarFormValues>({
    defaultValues: createInitialFormValues(existingReport),
  });

  const { reset, watch, setValue, getValues } = form;
  const watchedValues = watch();

  // Live validation: errors appear when a field is left (blur) or after Next/Save/Submit is clicked.
  const stepErrors = useMemo(() => {
    const all = validateStep(currentStep, watchedValues, !submitMode);
    if (showAll) return all;
    const visible: Record<string, string> = {};
    for (const [field, message] of Object.entries(all)) {
      if (touched.includes(field)) visible[field] = message;
    }
    return visible;
  }, [currentStep, watchedValues, showAll, submitMode, touched]);

  const resetErrorView = () => {
    setTouched([]);
    setShowAll(false);
  };

  useEffect(() => {
    if (existingReport) {
      reset(createInitialFormValues(existingReport));
    }
  }, [existingReport, reset]);

  useEffect(() => {
    if (existingReport) return;
    const currentRef = getValues('earRef');
    if (currentRef) return;

    let cancelled = false;
    setGeneratingRef(true);
    generateEarReference()
      .then((refStr) => {
        if (!cancelled && !getValues('earRef')) {
          setValue('earRef', refStr, { shouldDirty: false });
        }
      })
      .catch(() => {
        if (!cancelled && !getValues('earRef')) {
          const year = new Date().getFullYear();
          const rand = String(Math.floor(1000 + Math.random() * 9000));
          setValue('earRef', `EAR-${year}-${rand}`, { shouldDirty: false });
        }
      })
      .finally(() => {
        if (!cancelled) setGeneratingRef(false);
      });

    return () => {
      cancelled = true;
    };
  }, [existingReport, getValues, setValue]);

  const revenue = watch('totalRevenue');
  const expenses = watch('totalExpenses');
  const assets = watch('totalAssets');
  const liabilities = watch('totalLiabilities');

  useEffect(() => {
    setValue('netProfit', computeNetProfit(revenue, expenses));
  }, [revenue, expenses, setValue]);

  useEffect(() => {
    setValue('totalEquity', computeTotalEquity(assets, liabilities));
  }, [assets, liabilities, setValue]);

  const handleManualGenerateRef = async () => {
    setGeneratingRef(true);
    try {
      const refStr = await generateEarReference();
      setValue('earRef', refStr, { shouldDirty: true });
    } catch (err) {
      showFlash('err', err instanceof Error ? err.message : 'Unable to generate EAR reference.');
    } finally {
      setGeneratingRef(false);
    }
  };

  const handleNext = () => {
    const errors = validateStep(currentStep, getValues(), true);
    if (Object.keys(errors).length > 0) {
      setShowAll(true);
      showFlash('err', 'Please fix the highlighted fields before proceeding.');
      return;
    }

    resetErrorView();
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    setCurrentStep((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    resetErrorView();
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepSelect = (targetIndex: number) => {
    if (targetIndex <= currentStep) {
      resetErrorView();
      setCurrentStep(targetIndex);
      return;
    }

    const errors = validateStep(currentStep, getValues(), true);
    if (Object.keys(errors).length > 0) {
      setShowAll(true);
      showFlash('err', 'Fix the highlighted fields in the current step before jumping forward.');
      return;
    }
    resetErrorView();
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    setCurrentStep(targetIndex);
  };

  const handleSaveDraft = async () => {
    const { firstInvalidStep, errors } = validateForDraft(getValues());
    if (firstInvalidStep !== null) {
      setCurrentStep(firstInvalidStep);
      setShowAll(true);
      setSubmitMode(false);
      showFlash('err', Object.values(errors)[0] || 'Please fix the highlighted fields.');
      return;
    }
    try {
      const savedId = await saveDraft(getValues(), reportId);
      if (!reportId) {
        navigate(`/ear/${savedId}/edit`, { replace: true });
      }
    } catch (err) {
      showFlash('err', err instanceof Error ? err.message : 'Failed to save draft.');
    }
  };

  const handleSubmitEar = async () => {
    const { firstInvalidStep, errors } = validateAllForSubmit(getValues());
    if (firstInvalidStep !== null) {
      setSubmitMode(true);
      setShowAll(true);
      setCurrentStep(firstInvalidStep);
      showFlash(
        'err',
        `Please complete ${WIZARD_STEPS[firstInvalidStep].subtitle} before submitting.` +
          (Object.values(errors)[0] ? ` (${Object.values(errors)[0]})` : '')
      );
      return;
    }

    try {
      await submitReport(getValues(), reportId);
      // Go to the Pending Review list so the submitted report is visible as Pending
      navigate('/ear?status=Submitted');
    } catch (err) {
      showFlash('err', err instanceof Error ? err.message : 'Failed to submit EAR report.');
    }
  };

  const handleDocumentUploaded = async (
    fieldKey: keyof EarFormValues['documents'],
    meta: Omit<EarDocumentMetadata, 'id' | 'uploadedAt' | 'fieldKey' | 'uploadedBy'>
  ) => {
    if (!reportId) return;
    try {
      await saveDocumentMetadata(reportId, {
        ...meta,
        fieldKey,
        uploadedBy: getValues('auditorName') || 'Engagement Auditor',
      });
    } catch {
      // Non-blocking
    }
  };

  // Share the current step with the sidebar (the ref keeps the click handler up to date).
  const { setNav } = useContext(WizardNavContext);
  const selectRef = useRef(handleStepSelect);
  selectRef.current = handleStepSelect;

  useEffect(() => {
    setNav({ currentStep, select: (index) => selectRef.current(index) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep, setNav]);

  useEffect(() => () => setNav(null), [setNav]);

  const currentMeta = WIZARD_STEPS[currentStep];

  return (
    <div className="wizard-page">
      <div className="page-heading">
        <div>
          <h1>External Audit Report</h1>
          <p>Reference: {watchedValues.earRef || 'Generating...'}</p>
        </div>
        <Badge status={existingReport?.status ?? 'Draft'} />
      </div>

      <div className="step-pills" role="tablist" aria-label="EAR Wizard Steps">
        {WIZARD_STEPS.map((item, idx) => (
          <StepChip
            key={item.key}
            stepNumber={item.step}
            title={item.title}
            active={idx === currentStep}
            completed={completedSteps.includes(idx)}
            hasError={idx === currentStep && Object.keys(stepErrors).length > 0}
            onClick={() => handleStepSelect(idx)}
          />
        ))}
      </div>

      <div className="glass form-shell">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmitEar();
        }}
        noValidate
      >
        <div
          onBlur={(e) => {
            const name = (e.target as HTMLInputElement).name;
            if (name) setTouched((prev) => (prev.includes(name) ? prev : [...prev, name]));
          }}
        >
        <Sections1to9
          stepIndex={currentStep}
          form={form}
          stepErrors={stepErrors}
          masterData={masterData}
          generatingRef={generatingRef}
          onGenerateRef={handleManualGenerateRef}
          onDocumentUploaded={handleDocumentUploaded}
        />
        </div>

        <div className="form-actions">
          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={handleBack}
              disabled={currentStep === 0 || saving}
            >
              <FiArrowLeft aria-hidden="true" />
              <span>Previous</span>
            </button>
            <small>{currentMeta.subtitle}</small>
          </div>

          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={handleSaveDraft}
              disabled={saving}
            >
              <FiSave aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Draft'}</span>
            </button>

            {currentStep < WIZARD_STEPS.length - 1 ? (
              <button
                type="button"
                className="btn btn-gold"
                onClick={handleNext}
                disabled={saving}
              >
                <span>Next Step</span>
                <FiArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" className="btn btn-green" disabled={saving}>
                {saving ? <FiCheckCircle aria-hidden="true" /> : <FiSend aria-hidden="true" />}
                <span>{saving ? 'Submitting...' : 'Submit EAR Report'}</span>
              </button>
            )}
          </div>
        </div>
      </form>
      </div>
    </div>
  );
};