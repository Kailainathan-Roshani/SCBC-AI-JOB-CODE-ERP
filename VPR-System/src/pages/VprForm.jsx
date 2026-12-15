import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiCheck, FiEye } from 'react-icons/fi';
import ProgressBar from '../components/ProgressBar';
import StepChips from '../components/StepChips';
import { createInitialFormState, SECTIONS } from '../lib/formSchema';
import { addApplication } from '../lib/firestore';
import { validateAllSections, validateSection } from '../lib/validators';
import Business from '../sections/Business';
import Declaration from '../sections/Declaration';
import Documents from '../sections/Documents';
import Employment from '../sections/Employment';
import Family from '../sections/Family';
import Financial from '../sections/Financial';
import PersonalInfo from '../sections/PersonalInfo';
import Property from '../sections/Property';
import Sponsor from '../sections/Sponsor';
import TravelHistory from '../sections/TravelHistory';
import VisaDetails from '../sections/VisaDetails';

export const DRAFT_STORAGE_KEY = 'vpr_form_draft_v1';

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createInitialFormState();
    const parsed = JSON.parse(raw);
    const base = createInitialFormState();
    return {
      ...base,
      ...parsed,
      personal: { ...base.personal, ...(parsed.personal || {}) },
      visa: { ...base.visa, ...(parsed.visa || {}) },
      employment: { ...base.employment, ...(parsed.employment || {}) },
      business: { ...base.business, ...(parsed.business || {}) },
      financial: { ...base.financial, ...(parsed.financial || {}) },
      sponsor: { ...base.sponsor, ...(parsed.sponsor || {}) },
      travelHistory: { ...base.travelHistory, ...(parsed.travelHistory || {}) },
      family: { ...base.family, ...(parsed.family || {}) },
      property: { ...base.property, ...(parsed.property || {}) },
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      declaration: { ...base.declaration, ...(parsed.declaration || {}) },
    };
  } catch {
    return createInitialFormState();
  }
}

export default function VprForm() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [formState, setFormState] = useState(loadDraft);
  const [currentStep, setCurrentStep] = useState(() => {
    const n = Number(searchParams.get('step'));
    return Number.isInteger(n) && n >= 0 && n < SECTIONS.length ? n : 0;
  });
  const [completedSteps, setCompletedSteps] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formState));
    } catch {
      // Ignore storage quota errors
    }
  }, [formState]);

  // Sidebar click (?step=N) -> open that section
  useEffect(() => {
    const n = Number(searchParams.get('step'));
    if (Number.isInteger(n) && n >= 0 && n < SECTIONS.length && n !== currentStep) {
      setErrors({});
      setFlash(null);
      setCurrentStep(n);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Keep the URL in sync so the sidebar highlights the active section
  useEffect(() => {
    if (Number(searchParams.get('step')) !== currentStep) {
      setSearchParams({ step: String(currentStep) }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  const updateSection = (sectionKey, patch) => {
    setFormState((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        ...patch,
      },
    }));

    const cleared = { ...errors };
    for (const k of Object.keys(patch)) {
      delete cleared[k];
    }
    setErrors(cleared);
  };

  const handleSelectStep = (idx) => {
    setErrors({});
    setFlash(null);
    setCurrentStep(idx);
  };

  const handleNext = () => {
    const result = validateSection(currentStep, formState);
    if (!result.valid) {
      setErrors(result.errors);
      setFlash({ type: 'error', text: 'Please complete the highlighted required fields.' });
      return;
    }

    setErrors({});
    setFlash(null);
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
    setCurrentStep((prev) => Math.min(SECTIONS.length - 1, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setFlash(null);
    setCurrentStep((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReview = () => {
    navigate('/form/review', { state: { formState } });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateAllSections(formState);
    if (!check.valid) {
      const targetStep = check.firstInvalidIndex;
      setCurrentStep(targetStep);
      setErrors(check.sectionResults[targetStep]?.errors || {});
      setFlash({
        type: 'error',
        text: `Please fix validation errors in "${SECTIONS[targetStep].label}" before submitting.`,
      });
      return;
    }

    setSubmitting(true);
    setFlash(null);

    try {
      const { id, clientCode } = await addApplication(formState);
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate(`/form/success/${encodeURIComponent(clientCode)}`, {
        state: { id, clientCode, application: formState },
      });
    } catch (err) {
      setFlash({
        type: 'error',
        text: err?.message || 'Submission failed. Check your Firebase configuration and rules.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round(((currentStep + 1) / SECTIONS.length) * 100);
  const activeSection = SECTIONS[currentStep];

  const renderSection = () => {
    switch (currentStep) {
      case 0:
        return (
          <PersonalInfo
            data={formState.personal}
            errors={errors}
            onChange={(patch) => updateSection('personal', patch)}
          />
        );
      case 1:
        return (
          <VisaDetails
            data={formState.visa}
            errors={errors}
            onChange={(patch) => updateSection('visa', patch)}
          />
        );
      case 2:
        return (
          <Employment
            data={formState.employment}
            errors={errors}
            onChange={(patch) => updateSection('employment', patch)}
          />
        );
      case 3:
        return (
          <Business
            data={formState.business}
            employmentStatus={formState.employment.status}
            errors={errors}
            onChange={(patch) => updateSection('business', patch)}
          />
        );
      case 4:
        return (
          <Financial
            data={formState.financial}
            errors={errors}
            onChange={(patch) => updateSection('financial', patch)}
          />
        );
      case 5:
        return (
          <Sponsor
            data={formState.sponsor}
            errors={errors}
            onChange={(patch) => updateSection('sponsor', patch)}
          />
        );
      case 6:
        return (
          <TravelHistory
            data={formState.travelHistory}
            errors={errors}
            onChange={(patch) => updateSection('travelHistory', patch)}
          />
        );
      case 7:
        return (
          <Family
            data={formState.family}
            errors={errors}
            onChange={(patch) => updateSection('family', patch)}
          />
        );
      case 8:
        return (
          <Property
            data={formState.property}
            errors={errors}
            onChange={(patch) => updateSection('property', patch)}
          />
        );
      case 9:
        return (
          <Documents
            documents={formState.documents}
            onChange={(docs) => setFormState((prev) => ({ ...prev, documents: docs }))}
          />
        );
      case 10:
      default:
        return (
          <Declaration
            data={formState.declaration}
            formState={formState}
            errors={errors}
            onChange={(patch) => updateSection('declaration', patch)}
            onPreviewReview={handleOpenReview}
          />
        );
    }
  };

  return (
    <div className="container main">
      {flash && (
        <div className="flash-wrap">
          <div className={`flash ${flash.type}`}>
            <span>{flash.text}</span>
            <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss message">
              ×
            </button>
          </div>
        </div>
      )}

      <form className="form-shell" onSubmit={handleSubmit} noValidate>
        <div className="glass">
          <div className="form-topline">
            <div>
              <div className="eyebrow">Visa Purpose Report Intake</div>
              <h2>{activeSection.label}</h2>
            </div>
            <div style={{ minWidth: '220px' }}>
              <div className="row between" style={{ marginBottom: '.35rem' }}>
                <small className="muted">
                  Step {currentStep + 1} of {SECTIONS.length}
                </small>
                <span className="badge gold">{progressPct}%</span>
              </div>
              <ProgressBar percent={progressPct} />
            </div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <StepChips
              sections={SECTIONS}
              currentStep={currentStep}
              completedSteps={completedSteps}
              onSelect={handleSelectStep}
            />
          </div>
        </div>

        <div className="glass">
          {renderSection()}

          <div className="form-actions">
            {currentStep > 0 && (
              <button type="button" className="btn" onClick={handleBack} disabled={submitting}>
                <FiArrowLeft />
                <span>Back</span>
              </button>
            )}

            <button type="button" className="btn" onClick={handleOpenReview} disabled={submitting}>
              <FiEye />
              <span>Preview Summary</span>
            </button>

            {currentStep < SECTIONS.length - 1 ? (
              <button type="button" className="btn btn-gold" onClick={handleNext}>
                <span>Next Section</span>
                <FiArrowRight />
              </button>
            ) : (
              <button type="submit" className="btn btn-gold" disabled={submitting}>
                <FiCheck />
                <span>{submitting ? 'Submitting...' : 'Submit VPR Application'}</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}