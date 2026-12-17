import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isDevDummySubmissionAllowed } from '../../../firebase';
import StepIndicator from '../components/StepIndicator';
import { DocumentStatusBadge, WorkflowStatusBadge } from '../components/StatusBadge';
import { CTR_FORM_STEPS, CTR_STATUS } from '../constants';
import Step1Company from '../form/Step1Company';
import Step2Directors from '../form/Step2Directors';
import Step3Documents from '../form/Step3Documents';
import Step4ReviewPayment from '../form/Step4ReviewPayment';
import { useCTRApplication } from '../hooks/useCTRApplication';
import { useCTRUser } from '../hooks/useCTRUser';
import { getPersistenceMode } from '../services/ctrRepository';
import { ctrService } from '../services/ctrService';
import {
  createEmptyApplication,
  createEmptyDirector,
  syncComputedApplicationFields,
} from '../utils/formModel';
import { setAtPath } from '../utils/objectPath';
import {
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from '../utils/validation';
import { isEditableStatus } from '../utils/workflow';

export default function CTRForm({ basePath = '' }) {
  const { id: routeAppId } = useParams();
  const isEditMode = Boolean(routeAppId);
  const navigate = useNavigate();
  const { user, role } = useCTRUser();
  const { application: loadedApp, loading, error: loadError } = useCTRApplication(routeAppId);

  const [currentStep, setCurrentStep] = useState(1);
  const [formState, setFormState] = useState(() => createEmptyApplication());
  const [hydratedId, setHydratedId] = useState(null);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [devDummyBypass, setDevDummyBypass] = useState(false);

  const persistence = useMemo(() => getPersistenceMode(), []);
  const canUseDevDummyBypass =
    (persistence.mode === 'local_test' || persistence.demoMode === true) && isDevDummySubmissionAllowed();

  const buildPath = (suffix) => (basePath ? `${basePath}${suffix}` : suffix);

  useEffect(() => {
    if (!isEditMode) {
      setFormState(createEmptyApplication());
      setHydratedId(null);
      setErrors({});
      setBanner(null);
      setCurrentStep(1);
      return;
    }

    if (loadedApp && loadedApp.id !== hydratedId) {
      setFormState(syncComputedApplicationFields(loadedApp));
      setHydratedId(loadedApp.id);
    }
  }, [isEditMode, loadedApp, hydratedId]);

  const editable = isEditMode
    ? loadedApp
      ? isEditableStatus(loadedApp.status, role)
      : false
    : true;

  const completedSteps = useMemo(() => {
    const done = [];
    if (validateStep1(formState).valid) done.push(1);
    if (validateStep2(formState).valid) done.push(2);
    if (validateStep3(formState, { allowDevDummyBypass: devDummyBypass }).valid) done.push(3);
    if (validateStep4(formState).valid) done.push(4);
    return done;
  }, [formState, devDummyBypass]);

  const handleFieldChange = (path, value) => {
    setFormState((prev) => syncComputedApplicationFields(setAtPath(prev, path, value)));
    setErrors((prev) => {
      if (!prev[path]) return prev;
      const next = { ...prev };
      delete next[path];
      return next;
    });
  };

  const handleAddDirector = () => {
    setFormState((prev) =>
      syncComputedApplicationFields({
        ...prev,
        directors: [...(prev.directors || []), createEmptyDirector(prev.directors?.length || 0)],
      })
    );
  };

  const handleRemoveDirector = (index) => {
    setFormState((prev) => {
      if ((prev.directors || []).length <= 1) return prev;
      const nextDirectors = prev.directors.filter((_, idx) => idx !== index);
      return syncComputedApplicationFields({
        ...prev,
        directors: nextDirectors,
      });
    });
    setErrors({});
  };

  const handleDirectorChange = (index, field, value) => {
    setFormState((prev) => {
      const nextDirectors = [...(prev.directors || [])];
      nextDirectors[index] = {
        ...nextDirectors[index],
        [field]: value,
      };
      return syncComputedApplicationFields({
        ...prev,
        directors: nextDirectors,
      });
    });
    const errorKey = `directors.${index}.${field}`;
    setErrors((prev) => {
      if (!prev[errorKey]) return prev;
      const next = { ...prev };
      delete next[errorKey];
      return next;
    });
  };

  const runStepValidation = (stepNumber) => {
    if (stepNumber === 1) return validateStep1(formState);
    if (stepNumber === 2) return validateStep2(formState);
    if (stepNumber === 3) return validateStep3(formState, { allowDevDummyBypass: devDummyBypass });
    if (stepNumber === 4) return validateStep4(formState);
    return { valid: true, errors: {} };
  };

  const handleNext = () => {
    setBanner(null);
    if (currentStep === 1 || currentStep === 2) {
      const result = runStepValidation(currentStep);
      if (!result.valid) {
        setErrors(result.errors);
        setBanner({
          type: 'danger',
          message: 'Please correct the highlighted fields before continuing.',
        });
        return;
      }
    }
    setErrors({});
    setCurrentStep((prev) => Math.min(4, prev + 1));
  };

  const handleBack = () => {
    setBanner(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSaveDraft = async () => {
    setBanner(null);
    setErrors({});
    setBusyAction('draft');
    try {
      const saved = await ctrService.saveDraft(formState.id || routeAppId || null, formState, user);
      const synced = syncComputedApplicationFields(saved);
      setFormState(synced);
      setHydratedId(saved.id);
      setBanner({
        type: 'success',
        message: `Draft saved successfully. Reference: ${saved.referenceNumber}.`,
      });
      if (!isEditMode && saved.id) {
        navigate(buildPath(`/applications/${saved.id}/edit`), { replace: true });
      }
      return saved;
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        setErrors(err.details);
      }
      setBanner({ type: 'danger', message: err?.message || 'Unable to save draft.' });
      return null;
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmit = async () => {
    setBanner(null);
    setErrors({});
    setBusyAction('submit');
    try {
      const submitted = await ctrService.submitApplication({
        applicationId: formState.id || routeAppId || null,
        formData: formState,
        actor: user,
        devDummyBypass,
      });
      navigate(buildPath(`/applications/${submitted.id}`), {
        state: {
          flashMessage:
            submitted.status === CTR_STATUS.RESUBMITTED
              ? `Application ${submitted.referenceNumber} resubmitted for verification.`
              : `Application ${submitted.referenceNumber} submitted for verification.`,
        },
      });
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        setErrors(err.details);
        const keys = Object.keys(err.details);
        if (keys.some((k) => k.startsWith('company.'))) setCurrentStep(1);
        else if (keys.some((k) => k.startsWith('directors'))) setCurrentStep(2);
        else if (keys.includes('documents')) setCurrentStep(3);
      }
      setBanner({ type: 'danger', message: err?.message || 'Unable to submit application.' });
    } finally {
      setBusyAction(null);
    }
  };

  if (isEditMode && loading) {
    return (
      <div className="ctr-card text-center py-5">
        <div className="spinner-border text-warning mb-2" role="status" />
        <div className="small" style={{ color: '#9fb2cc' }}>
          Loading CTR application...
        </div>
      </div>
    );
  }

  if (isEditMode && (loadError || !loadedApp)) {
    return (
      <div className="ctr-card">
        <div className="alert alert-danger mb-3">
          {loadError || 'The requested CTR application could not be found.'}
        </div>
        <Link to={buildPath('/applications')} className="btn ctr-btn-outline-gold">
          Back to Applications
        </Link>
      </div>
    );
  }

  const isResubmission = formState.status === CTR_STATUS.CORRECTION_REQUIRED;

  return (
    <div className="d-flex flex-column gap-3">
      <header className="ctr-topbar">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h2 className="ctr-page-title mb-0">
              {isEditMode
                ? `Edit Application ${formState.referenceNumber || ''}`
                : 'New CTR Application'}
            </h2>
            {formState.referenceNumber ? (
              <WorkflowStatusBadge status={formState.status} />
            ) : null}
            <DocumentStatusBadge summary={formState.documentSummary} />
          </div>
          <p className="ctr-page-subtitle">
            Complete all four steps. You may save as a Draft at any stage.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link
            to={isEditMode ? buildPath(`/applications/${routeAppId}`) : buildPath('/')}
            className="btn ctr-btn-navy"
          >
            Cancel
          </Link>
          {editable ? (
            <button
              type="button"
              className="btn ctr-btn-outline-gold"
              disabled={Boolean(busyAction)}
              onClick={handleSaveDraft}
            >
              <i className="bi bi-save me-1" />
              {busyAction === 'draft' ? 'Saving...' : 'Save Draft'}
            </button>
          ) : null}
        </div>
      </header>

      {isResubmission && formState.adminReview?.remarks ? (
        <div className="alert alert-warning mb-0 d-flex align-items-start gap-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill mt-1" />
          <div>
            <div className="fw-bold">Correction Requested by Admin Reviewer</div>
            <div className="small">{formState.adminReview.remarks}</div>
          </div>
        </div>
      ) : null}

      {!editable ? (
        <div className="alert ctr-alert-navy mb-0">
          <i className="bi bi-lock-fill text-warning me-2" />
          This application is currently in read-only mode because its workflow status is{' '}
          <strong>{formState.status}</strong>.
        </div>
      ) : null}

      {banner ? (
        <div
          className={`alert py-2 px-3 mb-0 alert-${banner.type}`}
          role="alert"
        >
          {banner.message}
        </div>
      ) : null}

      <StepIndicator
        steps={CTR_FORM_STEPS}
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepSelect={(stepNum) => {
          setBanner(null);
          setCurrentStep(stepNum);
        }}
      />

      <section className="ctr-card">
        {currentStep === 1 ? (
          <Step1Company
            application={formState}
            errors={errors}
            onFieldChange={handleFieldChange}
            disabled={!editable}
          />
        ) : null}

        {currentStep === 2 ? (
          <Step2Directors
            application={formState}
            errors={errors}
            onAddDirector={handleAddDirector}
            onRemoveDirector={handleRemoveDirector}
            onDirectorChange={handleDirectorChange}
            disabled={!editable}
          />
        ) : null}

        {currentStep === 3 ? (
          <Step3Documents
            application={formState}
            errors={errors}
            actor={user}
            editable={editable}
            onUploaded={(updated) => setFormState(syncComputedApplicationFields(updated))}
            onSaveDraftFirst={handleSaveDraft}
          />
        ) : null}

        {currentStep === 4 ? (
          <Step4ReviewPayment
            application={formState}
            errors={errors}
            onFieldChange={handleFieldChange}
            disabled={!editable}
            canUseDevDummyBypass={canUseDevDummyBypass}
            devDummyBypass={devDummyBypass}
            onToggleDevDummyBypass={setDevDummyBypass}
          />
        ) : null}

        <div className="mt-4 pt-3 border-top border-secondary border-opacity-25 d-flex flex-wrap justify-content-between gap-2">
          <div>
            {currentStep > 1 ? (
              <button
                type="button"
                className="btn ctr-btn-navy"
                onClick={handleBack}
                disabled={Boolean(busyAction)}
              >
                <i className="bi bi-arrow-left me-1" />
                Previous Step
              </button>
            ) : null}
          </div>

          <div className="d-flex flex-wrap gap-2">
            {editable ? (
              <button
                type="button"
                className="btn ctr-btn-outline-gold"
                onClick={handleSaveDraft}
                disabled={Boolean(busyAction)}
              >
                <i className="bi bi-save me-1" />
                {busyAction === 'draft' ? 'Saving...' : 'Save Draft'}
              </button>
            ) : null}

            {currentStep < 4 ? (
              <button
                type="button"
                className="btn ctr-btn-gold"
                onClick={handleNext}
                disabled={Boolean(busyAction)}
              >
                Next Step
                <i className="bi bi-arrow-right ms-1" />
              </button>
            ) : editable ? (
              <button
                type="button"
                className="btn ctr-btn-gold"
                onClick={handleSubmit}
                disabled={Boolean(busyAction)}
              >
                <i className="bi bi-send-check me-1" />
                {busyAction === 'submit'
                  ? 'Submitting...'
                  : isResubmission
                    ? 'Resubmit for Verification'
                    : 'Submit for Verification'}
              </button>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
