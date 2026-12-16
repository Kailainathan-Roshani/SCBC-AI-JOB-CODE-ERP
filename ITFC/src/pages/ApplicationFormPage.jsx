import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Save, Send, AlertTriangle } from 'lucide-react';
import ConfirmActionModal from '../components/ConfirmActionModal';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';
import StatusBadge from '../components/StatusBadge';
import WizardStepper from '../components/WizardStepper';
import Step1ClientDetails from '../components/wizard/Step1ClientDetails';
import Step2TaxpayerCategoryIncome from '../components/wizard/Step2TaxpayerCategoryIncome';
import Step3SupportingDocuments from '../components/wizard/Step3SupportingDocuments';
import Step4FeePayment from '../components/wizard/Step4FeePayment';
import Step5ReviewSubmit from '../components/wizard/Step5ReviewSubmit';
import {
  APPLICATION_STATUSES,
  isEditableApplicationStatus,
} from '../constants/statuses';
import { useAuth } from '../hooks/useAuth';
import {
  createApplication,
  fetchApplicationById,
  updateApplication,
} from '../services/applicationService';
import { createEmptyApplicationData } from '../utils/normalizers';
import {
  validateAllSteps,
  validateDraftMinimum,
  validateStep,
} from '../utils/validation';

export default function ApplicationFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(() => createEmptyApplicationData());
  const [stepErrors, setStepErrors] = useState({});
  const [completedSteps, setCompletedSteps] = useState({});
  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [resubmissionNote, setResubmissionNote] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!isEditMode) {
      setFormData(createEmptyApplicationData());
      setLoadingExisting(false);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setLoadingExisting(true);
    fetchApplicationById(id)
      .then((doc) => {
        if (cancelled) return;
        if (!doc) {
          setLoadError(new Error('ITFC application not found.'));
        } else {
          setFormData(doc);
          const validation = validateAllSteps(doc);
          setCompletedSteps({
            1: Object.keys(validation.byStep[1]).length === 0,
            2: Object.keys(validation.byStep[2]).length === 0,
            3: Object.keys(validation.byStep[3]).length === 0,
            4: Object.keys(validation.byStep[4]).length === 0,
          });
        }
        setLoadingExisting(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err);
        setLoadingExisting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const isCorrectionMode =
    isEditMode && formData.status === APPLICATION_STATUSES.CORRECTION_REQUIRED;
  const isLocked =
    isEditMode && !loadingExisting && !loadError && !isEditableApplicationStatus(formData.status);

  const handleNext = () => {
    setSubmitError(null);
    const errs = validateStep(currentStep, formData);
    setStepErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }
    setCompletedSteps((prev) => ({ ...prev, [currentStep]: true }));
    setCurrentStep((s) => Math.min(5, s + 1));
  };

  const handlePrevious = () => {
    setStepErrors({});
    setSubmitError(null);
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const handleJumpToStep = (targetStep) => {
    setSubmitError(null);
    if (targetStep <= currentStep) {
      setStepErrors({});
      setCurrentStep(targetStep);
      return;
    }
    // Validate current step before moving forward via stepper
    const errs = validateStep(currentStep, formData);
    setStepErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setCompletedSteps((prev) => ({ ...prev, [currentStep]: true }));
    setCurrentStep(targetStep);
  };

  const handleSaveDraft = async () => {
    setSubmitError(null);
    setSavedNotice('');
    const draftErrors = validateDraftMinimum(formData);
    if (Object.keys(draftErrors).length > 0) {
      setStepErrors(draftErrors);
      setCurrentStep(1);
      return;
    }

    setSavingDraft(true);
    try {
      if (isEditMode) {
        await updateApplication(id, formData, {
          submitNow: false,
          actor: currentUser,
        });
        setSavedNotice('Draft application changes saved to Firestore.');
      } else {
        const created = await createApplication(formData, {
          submitNow: false,
          actor: currentUser,
        });
        navigate(`/applications/${created.id}/edit`, {
          replace: true,
        });
        setSavedNotice(
          `Draft ${created.referenceNumber} saved to Firestore.`
        );
      }
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRequestSubmit = () => {
    setSubmitError(null);
    const validation = validateAllSteps(formData);
    if (!validation.isValid) {
      const firstInvalidStep = [1, 2, 3, 4].find(
        (n) => Object.keys(validation.byStep[n]).length > 0
      );
      if (firstInvalidStep) {
        setStepErrors(validation.byStep[firstInvalidStep]);
        setCurrentStep(firstInvalidStep);
      }
      return;
    }
    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (isEditMode) {
        await updateApplication(id, formData, {
          submitNow: true,
          resubmissionNote,
          actor: currentUser,
        });
        setConfirmSubmitOpen(false);
        navigate(`/applications/${id}`);
      } else {
        const created = await createApplication(formData, {
          submitNow: true,
          actor: currentUser,
        });
        setConfirmSubmitOpen(false);
        navigate(`/applications/${created.id}`);
      }
    } catch (err) {
      setConfirmSubmitOpen(false);
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="scbc-panel p-4 text-center text-scbc-muted">
        Loading application from Firestore...
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <FirebaseNoticeBanner error={loadError} />
        <Link to="/applications" className="btn btn-sm btn-scbc-outline">
          Back to Applications
        </Link>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="scbc-panel p-4">
        <div className="d-flex align-items-center gap-2 mb-2">
          <AlertTriangle size={18} className="text-scbc-gold" />
          <h2 className="h5 mb-0 fw-bold">Application Editing Locked</h2>
        </div>
        <p className="small text-scbc-muted mb-3">
          Application <strong className="font-mono">{formData.referenceNumber}</strong> is
          currently in <strong>{formData.status}</strong> status. Only{' '}
          <code>Draft</code> or <code>Correction Required</code> applications can
          be edited via the 5-step wizard.
        </p>
        <Link to={`/applications/${id}`} className="btn btn-sm btn-scbc-cyan">
          View Application Details
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h2 className="h4 fw-bold mb-0">
              {isCorrectionMode
                ? `Correct & Resubmit ${formData.referenceNumber}`
                : isEditMode
                  ? `Edit Draft ${formData.referenceNumber}`
                  : 'New ITFC Application'}
            </h2>
            {isEditMode && <StatusBadge status={formData.status} />}
          </div>
          <p className="small text-scbc-muted mb-0">
            Five-step Income Tax File Creation intake and verification wizard.
          </p>
        </div>

        <Link
          to={isEditMode ? `/applications/${id}` : '/applications'}
          className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          <span>{isEditMode ? 'Back to Details' : 'All Applications'}</span>
        </Link>
      </div>

      {isCorrectionMode && formData.reviewInfo?.correctionRemarks && (
        <div className="scbc-notice scbc-notice-warning mb-3" role="alert">
          <div className="fw-semibold">Admin Correction Remarks</div>
          <div className="small mt-1">{formData.reviewInfo.correctionRemarks}</div>
        </div>
      )}

      {submitError && <FirebaseNoticeBanner error={submitError} />}

      {savedNotice && (
        <div className="scbc-notice scbc-notice-success mb-3" role="status">
          {savedNotice}
        </div>
      )}

      <WizardStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepClick={handleJumpToStep}
      />

      {currentStep === 1 && (
        <Step1ClientDetails
          formData={formData}
          errors={stepErrors}
          onChange={setFormData}
        />
      )}

      {currentStep === 2 && (
        <Step2TaxpayerCategoryIncome
          formData={formData}
          errors={stepErrors}
          onChange={setFormData}
        />
      )}

      {currentStep === 3 && (
        <Step3SupportingDocuments
          formData={formData}
          errors={stepErrors}
          onChange={setFormData}
        />
      )}

      {currentStep === 4 && (
        <Step4FeePayment
          formData={formData}
          errors={stepErrors}
          onChange={setFormData}
        />
      )}

      {currentStep === 5 && (
        <Step5ReviewSubmit
          formData={formData}
          isCorrectionMode={isCorrectionMode}
          resubmissionNote={resubmissionNote}
          onResubmissionNoteChange={setResubmissionNote}
          onJumpToStep={(stepNum) => {
            setStepErrors({});
            setCurrentStep(stepNum);
          }}
        />
      )}

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-4">
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-scbc-outline d-inline-flex align-items-center gap-1"
            disabled={currentStep === 1}
            onClick={handlePrevious}
          >
            <ArrowLeft size={15} />
            <span>Previous</span>
          </button>

          {!isCorrectionMode && (
            <button
              type="button"
              className="btn btn-scbc-cyan d-inline-flex align-items-center gap-1"
              disabled={savingDraft || submitting}
              onClick={handleSaveDraft}
            >
              <Save size={15} />
              <span>{savingDraft ? 'Saving Draft...' : 'Save Draft'}</span>
            </button>
          )}
        </div>

        <div className="d-flex gap-2">
          {currentStep < 5 ? (
            <button
              type="button"
              className="btn btn-scbc-gold d-inline-flex align-items-center gap-1"
              onClick={handleNext}
            >
              <span>Next Step</span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-scbc-emerald d-inline-flex align-items-center gap-1"
              disabled={submitting || savingDraft}
              onClick={handleRequestSubmit}
            >
              <Send size={15} />
              <span>
                {isCorrectionMode
                  ? 'Resubmit for Verification'
                  : 'Submit Application'}
              </span>
            </button>
          )}
        </div>
      </div>

      <ConfirmActionModal
        open={confirmSubmitOpen}
        title={
          isCorrectionMode
            ? 'Confirm Resubmission for Verification'
            : 'Confirm Application Submission'
        }
        message={
          isCorrectionMode
            ? `Resubmit corrected application ${formData.referenceNumber} for admin verification? Status will transition to "Pending Verification".`
            : 'Submit this ITFC application for admin verification? Status will be set to "Pending Verification".'
        }
        confirmLabel={
          isCorrectionMode ? 'Resubmit Application' : 'Confirm & Submit'
        }
        confirmVariant="emerald"
        busy={submitting}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </div>
  );
}
