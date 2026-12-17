import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import WizardStepper from '../components/WizardStepper';
import Step1DirectorDetails from '../components/wizard/Step1DirectorDetails';
import Step2CompanyDetails from '../components/wizard/Step2CompanyDetails';
import Step3IncomeDetails from '../components/wizard/Step3IncomeDetails';
import Step4Documents from '../components/wizard/Step4Documents';
import Step5FeeReviewSubmit from '../components/wizard/Step5FeeReviewSubmit';
import { resolveModulePath } from '../constants/navigation';
import { APPLICATION_STATUS } from '../constants/statuses';
import { isStorageAvailable } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import { useItfdApplication } from '../hooks/useItfdApplication';
import {
  createItfdApplication,
  updateItfdApplication,
} from '../services/itfdService';
import {
  createInitialApplicationForm,
  hydrateFormFromApplication,
} from '../utils/formModel';
import {
  validateDraftForm,
  validateForSubmission,
  validateStep,
} from '../utils/validation';
import { canUserEditApplication, isEditableStatus } from '../utils/workflow';

export default function ApplicationFormPage({ basePath = '' }) {
  const { id: routeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isSharedTesting, isFirebaseConfigured } = useAuth();

  const [activeId, setActiveId] = useState(routeId || null);
  const [referenceNumber, setReferenceNumber] = useState(null);
  const { application, loading, error: loadError } = useItfdApplication(activeId);

  const [form, setForm] = useState(() => createInitialApplicationForm());
  const [currentStep, setCurrentStep] = useState(
    location.state?.jumpToStep || 1
  );
  const [errors, setErrors] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formError, setFormError] = useState(null);

  const hydratedForIdRef = useRef(null);

  useEffect(() => {
    if (routeId && routeId !== activeId) {
      setActiveId(routeId);
      hydratedForIdRef.current = null;
    } else if (!routeId && activeId && !referenceNumber) {
      setActiveId(null);
      hydratedForIdRef.current = null;
      setForm(createInitialApplicationForm());
    }
  }, [routeId, activeId, referenceNumber]);

  useEffect(() => {
    if (application && hydratedForIdRef.current !== application.id) {
      setForm(hydrateFormFromApplication(application));
      setReferenceNumber(application.referenceNumber || null);
      hydratedForIdRef.current = application.id;
    }
  }, [application]);

  const completedSteps = useMemo(() => {
    const done = [];
    for (let s = 1; s <= 4; s += 1) {
      if (validateStep(s, form, { isStorageAvailable }).isValid) {
        done.push(s);
      }
    }
    if (
      validateStep(5, form, { isStorageAvailable }).isValid &&
      confirmed
    ) {
      done.push(5);
    }
    return done;
  }, [form, confirmed]);

  const isCorrectionMode =
    application?.status === APPLICATION_STATUS.CORRECTION_REQUIRED;
  const isBusy = savingDraft || submitting;

  const isEditForbidden =
    Boolean(application) &&
    (!isEditableStatus(application.status) ||
      !canUserEditApplication(application, user, isSharedTesting));

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    setFormError(null);
  }

  function handleDocumentsChange(nextDocs) {
    setForm((prev) => ({ ...prev, documents: nextDocs }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith('doc_')) delete next[k];
      });
      return next;
    });
  }

  function handleStepSelect(stepNum) {
    setCurrentStep(stepNum);
    setFormError(null);
  }

  function handleNext() {
    const check = validateStep(currentStep, form, { isStorageAvailable });
    if (!check.isValid) {
      setErrors(check.errors);
      setFormError(
        'Please resolve the highlighted fields in this step before continuing.'
      );
      return;
    }
    setErrors({});
    setFormError(null);
    setCurrentStep((s) => Math.min(5, s + 1));
  }

  function handlePrevious() {
    setFormError(null);
    setCurrentStep((s) => Math.max(1, s - 1));
  }

  async function saveDraftOrProgress() {
    if (isBusy) return null;
    setFormError(null);
    setFeedback(null);

    const check = validateDraftForm(form);
    if (!check.isValid) {
      setErrors(check.errors);
      setFormError(
        Object.values(check.errors)[0] ||
          'Provide valid minimal Director identification before saving.'
      );
      setCurrentStep(1);
      return null;
    }

    setErrors({});
    setSavingDraft(true);
    try {
      if (!activeId) {
        const res = await createItfdApplication({
          form,
          targetStatus: APPLICATION_STATUS.DRAFT,
          user,
          isStorageAvailable,
        });
        hydratedForIdRef.current = res.id;
        setActiveId(res.id);
        setReferenceNumber(res.referenceNumber);
        setFeedback(
          `Draft saved successfully to Firestore. Reference Number: ${res.referenceNumber}`
        );
        navigate(resolveModulePath(basePath, `applications/${res.id}/edit`), {
          replace: true,
        });
        return res.id;
      }

      const targetStatus = isCorrectionMode
        ? APPLICATION_STATUS.CORRECTION_REQUIRED
        : APPLICATION_STATUS.DRAFT;

      const res = await updateItfdApplication({
        applicationId: activeId,
        form,
        targetStatus,
        user,
        isStorageAvailable,
      });
      setReferenceNumber(res.referenceNumber);
      setFeedback(
        isCorrectionMode
          ? `Correction edits saved for ${res.referenceNumber}. Click Resubmit Application when ready.`
          : `Draft ${res.referenceNumber} updated in Firestore.`
      );
      return res.id;
    } catch (err) {
      setFormError(err.message);
      return null;
    } finally {
      setSavingDraft(false);
    }
  }

  function handleRequestSubmit() {
    if (isBusy) return;
    setFormError(null);
    setFeedback(null);

    const check = validateForSubmission(form, { isStorageAvailable });
    if (!check.isValid) {
      setErrors(check.errors);
      setCurrentStep(check.firstInvalidStep || 1);
      setFormError(
        `Complete all mandatory fields (starting at Step ${
          check.firstInvalidStep || 1
        }) before submitting.`
      );
      return;
    }

    if (currentStep !== 5) {
      setCurrentStep(5);
      setFormError(
        'Review the complete summary on Step 5 and tick the confirmation box before submitting.'
      );
      return;
    }

    if (!confirmed) {
      setFormError(
        'Tick the confirmation checkbox below the Application Summary before submitting.'
      );
      return;
    }

    setErrors({});
    setSubmitModalOpen(true);
  }

  async function handleConfirmSubmit() {
    if (isBusy) return;
    setSubmitting(true);
    setFormError(null);

    try {
      let result;
      if (!activeId) {
        result = await createItfdApplication({
          form,
          targetStatus: APPLICATION_STATUS.PENDING_VERIFICATION,
          user,
          isStorageAvailable,
        });
      } else {
        result = await updateItfdApplication({
          applicationId: activeId,
          form,
          targetStatus: APPLICATION_STATUS.PENDING_VERIFICATION,
          user,
          isStorageAvailable,
        });
      }
      setSubmitModalOpen(false);
      navigate(resolveModulePath(basePath, `applications/${result.id}`), {
        state: {
          justSubmitted: true,
          referenceNumber: result.referenceNumber,
        },
      });
    } catch (err) {
      setSubmitModalOpen(false);
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (routeId && loading) {
    return (
      <div className="itfd-card p-5 text-center">
        <div className="spinner-border text-warning mb-2" role="status" />
        <div className="small itfd-text-secondary">
          Loading ITFD application from Firestore...
        </div>
      </div>
    );
  }

  if (routeId && loadError) {
    return (
      <div className="itfd-notice itfd-notice-red" role="alert">
        <span>{loadError}</span>
      </div>
    );
  }

  if (routeId && !loading && !application) {
    return (
      <div className="itfd-card p-4">
        <div className="itfd-notice itfd-notice-red mb-3">
          <span>ITFD application record was not found.</span>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-itfd-ghost"
          onClick={() => navigate(resolveModulePath(basePath, 'applications'))}
        >
          Back to Application Management
        </button>
      </div>
    );
  }

  if (isEditForbidden) {
    return (
      <div className="itfd-card p-4">
        <div className="itfd-notice itfd-notice-gold mb-3">
          <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
          <div>
            <div className="fw-bold">Editing Restricted</div>
            <div className="small mt-1">
              This application ({application.referenceNumber}) is currently in{' '}
              <strong>{application.status}</strong> status or belongs to
              another user. Only eligible Draft or Correction Required records
              may be edited.
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-itfd-cyan"
          onClick={() =>
            navigate(
              resolveModulePath(basePath, `applications/${application.id}`)
            )
          }
        >
          View Application Details
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <div>
            <h3 className="itfd-card-title">
              <span>
                {isCorrectionMode
                  ? 'Correct & Resubmit ITFD Application'
                  : activeId
                  ? 'Edit ITFD Draft Application'
                  : 'New ITFD Application'}
              </span>
              {referenceNumber && (
                <span className="itfd-mono badge bg-warning text-dark ms-2">
                  {referenceNumber}
                </span>
              )}
            </h3>
            <div className="small itfd-text-secondary mt-1">
              All fields are preserved when navigating between steps. Save Draft
              requires only minimal Director identification.
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
            onClick={() => setCurrentStep(5)}
          >
            <Eye size={14} />
            <span>Review Summary</span>
          </button>
        </div>

        <div className="p-3 p-md-4">
          {isCorrectionMode && application?.review?.correctionRemarks && (
            <div className="itfd-notice itfd-notice-red mb-3">
              <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
              <div className="small">
                <strong>Admin Correction Remarks:</strong>{' '}
                {application.review.correctionRemarks}
              </div>
            </div>
          )}

          {feedback && (
            <div className="itfd-notice itfd-notice-emerald mb-3" role="status">
              <CheckCircle2 size={18} className="flex-shrink-0 mt-1" />
              <span className="small">{feedback}</span>
            </div>
          )}

          {formError && (
            <div className="itfd-notice itfd-notice-red mb-3" role="alert">
              <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
              <span className="small">{formError}</span>
            </div>
          )}

          <WizardStepper
            currentStep={currentStep}
            onStepSelect={handleStepSelect}
            completedSteps={completedSteps}
          />

          <div className="mb-4">
            {currentStep === 1 && (
              <Step1DirectorDetails
                form={form}
                errors={errors}
                onChange={handleFieldChange}
              />
            )}
            {currentStep === 2 && (
              <Step2CompanyDetails
                form={form}
                errors={errors}
                onChange={handleFieldChange}
              />
            )}
            {currentStep === 3 && (
              <Step3IncomeDetails
                form={form}
                errors={errors}
                onChange={handleFieldChange}
              />
            )}
            {currentStep === 4 && (
              <Step4Documents
                applicationId={activeId}
                form={form}
                errors={errors}
                onDocumentsChange={handleDocumentsChange}
                onEnsureDraftId={saveDraftOrProgress}
              />
            )}
            {currentStep === 5 && (
              <Step5FeeReviewSubmit
                form={form}
                errors={errors}
                onChange={handleFieldChange}
                onJumpToStep={handleStepSelect}
                confirmed={confirmed}
                onConfirmedChange={setConfirmed}
              />
            )}
          </div>

          <div
            className="pt-3 d-flex justify-content-between align-items-center flex-wrap gap-2"
            style={{ borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}
          >
            <div className="d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost d-inline-flex align-items-center gap-1"
                disabled={isBusy}
                onClick={() => navigate(resolveModulePath(basePath, ''))}
              >
                <XCircle size={14} />
                <span>Cancel</span>
              </button>

              {currentStep > 1 && (
                <button
                  type="button"
                  className="btn btn-sm btn-itfd-ghost d-inline-flex align-items-center gap-1"
                  disabled={isBusy}
                  onClick={handlePrevious}
                >
                  <ArrowLeft size={14} />
                  <span>Previous</span>
                </button>
              )}
            </div>

            <div className="d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-sm btn-itfd-cyan d-inline-flex align-items-center gap-1"
                disabled={isBusy || !isFirebaseConfigured}
                onClick={saveDraftOrProgress}
              >
                <Save size={14} />
                <span>
                  {savingDraft
                    ? 'Saving...'
                    : isCorrectionMode
                    ? 'Save Edits'
                    : 'Save Draft'}
                </span>
              </button>

              {currentStep < 5 ? (
                <button
                  type="button"
                  className="btn btn-sm btn-itfd-gold d-inline-flex align-items-center gap-1"
                  disabled={isBusy}
                  onClick={handleNext}
                >
                  <span>Next</span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-itfd-emerald d-inline-flex align-items-center gap-1"
                  disabled={isBusy || !isFirebaseConfigured}
                  onClick={handleRequestSubmit}
                >
                  <Send size={14} />
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : isCorrectionMode
                      ? 'Resubmit Application'
                      : 'Submit Application'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={submitModalOpen}
        title={
          isCorrectionMode
            ? 'Confirm Resubmission'
            : 'Confirm Application Submission'
        }
        variant="emerald"
        confirmLabel={
          isCorrectionMode ? 'Resubmit for Verification' : 'Submit Application'
        }
        loading={submitting}
        message={`This will submit the ITFD application for ${form.directorFullName} (${form.companyName} — ${form.assessmentYear}) with Pending Verification status and record an immutable activity entry.`}
        onCancel={() => !submitting && setSubmitModalOpen(false)}
        onConfirm={handleConfirmSubmit}
      />
    </div>
  );
}
