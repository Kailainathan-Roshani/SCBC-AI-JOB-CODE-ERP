import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StepIndicator from '../components/StepIndicator.jsx';
import { CUR_BASE, STATUS, STEPS } from '../constants.js';
import Step1ApplicantBusiness from '../form/Step1ApplicantBusiness.jsx';
import Step2ProprietorsDirectors from '../form/Step2ProprietorsDirectors.jsx';
import Step3TaxBank from '../form/Step3TaxBank.jsx';
import Step4Documents from '../form/Step4Documents.jsx';
import Step5FeePayment from '../form/Step5FeePayment.jsx';
import useCURUser from '../hooks/useCURUser.js';
import {
  createApplication,
  getApplication,
  newApplicationId,
  saveDraft,
  submitApplication,
} from '../services/curService.js';
import { emptyForm, toFormState } from '../utils/formModel.js';
import { setIn } from '../utils/objectPath.js';
import { validateForSubmit, validateStep } from '../utils/validation.js';
import { canCreate, canEditForm } from '../utils/workflow.js';

export default function CURForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useCURUser();
  const isNew = !id;

  const [generatedId] = useState(() => (isNew ? newApplicationId() : null));
  const appId = id || generatedId;
  const existsRef = useRef(!isNew);
  const appObjRef = useRef(null);

  const [app, setApp] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (isNew) return;
    let active = true;
    setLoading(true);
    getApplication(id)
      .then((loadedApp) => {
        if (!active) return;
        if (!loadedApp) {
          setLoadError('CUR application not found.');
          return;
        }
        const state = toFormState(loadedApp);
        appObjRef.current = loadedApp;
        setApp(loadedApp);
        setForm(state);
        setCompletedSteps(
          STEPS.map((s) => s.n).filter(
            (n) => Object.keys(validateStep(n, state)).length === 0,
          ),
        );
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err?.code === 'permission-denied'
            ? 'You do not have permission to access this CUR application.'
            : err?.message || 'Could not load CUR application.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isNew]);

  const update = (path, value) => {
    setForm((prev) => setIn(prev, path, value));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[path];
      if (path === 'proprietorsDirectors') {
        Object.keys(next).forEach((k) => {
          if (k.startsWith('proprietorsDirectors')) delete next[k];
        });
      }
      return next;
    });
    setNotice(null);
  };

  const persistDraft = async (data = form) => {
    if (!existsRef.current) {
      await createApplication(appId, user, data);
      existsRef.current = true;
      const created = await getApplication(appId);
      appObjRef.current = created;
      setApp(created);
      return created;
    }
    const currentApp = appObjRef.current || app;
    await saveDraft(currentApp, user, data);
    const refreshed = await getApplication(appId);
    if (refreshed) {
      appObjRef.current = refreshed;
      setApp(refreshed);
    }
    return refreshed || currentApp;
  };

  const ensureApplication = async () => {
    if (existsRef.current && (appObjRef.current || app)) {
      return appObjRef.current || app;
    }
    return persistDraft(form);
  };

  const runGuarded = async (fn) => {
    setSaving(true);
    try {
      await fn();
      return true;
    } catch (err) {
      if (err?.errors && Object.keys(err.errors).length) {
        setErrors(err.errors);
      }
      setNotice({
        type: 'danger',
        text:
          err?.code === 'permission-denied'
            ? 'Action rejected by security rules. Ensure you are the owner and the application is Draft or Correction Required.'
            : err?.message || 'Save failed.',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    const stepErrors = validateStep(step, form);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      setNotice({
        type: 'danger',
        text: 'Please resolve the highlighted validation errors before continuing.',
      });
      return;
    }

    if (step < STEPS.length) {
      const ok = await runGuarded(() => persistDraft(form));
      if (ok) {
        setCompletedSteps((prev) => [...new Set([...prev, step])]);
        setStep(step + 1);
        setNotice(null);
        window.scrollTo?.(0, 0);
      }
    }
  };

  const handleSaveDraft = async () => {
    if (!String(form.applicantDetails?.businessName || '').trim()) {
      setStep(1);
      setErrors({
        'applicantDetails.businessName':
          'Enter at least the Business / Company Name to save a draft.',
      });
      setNotice({
        type: 'danger',
        text: 'Enter at least the Business / Company Name before saving a draft.',
      });
      return;
    }
    const ok = await runGuarded(() => persistDraft(form));
    if (ok) {
      setNotice({
        type: 'success',
        text: `Draft ${appObjRef.current?.referenceNo || ''} saved to Firestore.`,
      });
    }
  };

  const handleDocumentsSynced = (nextDocuments) => {
    setForm((prev) => ({ ...prev, documents: nextDocuments }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith('documents.')) delete next[k];
      });
      return next;
    });
  };

  const handleSubmit = async () => {
    const check = validateForSubmit(form);
    if (!check.ok) {
      setErrors(check.errors);
      setStep(check.stepsWithErrors[0]);
      setNotice({
        type: 'danger',
        text: `Cannot submit yet. Please complete required items in step(s): ${check.stepsWithErrors.join(', ')}.`,
      });
      return;
    }

    const ok = await runGuarded(async () => {
      const activeApp = await ensureApplication();
      await submitApplication(activeApp, user, form);
    });

    if (ok) {
      const msg =
        app?.status === STATUS.CORRECTION_REQUIRED
          ? 'Application corrected and resubmitted for verification.'
          : 'Application submitted for verification.';
      navigate(`${CUR_BASE}/view/${appId}`, { state: { message: msg } });
    }
  };

  if (isNew && !canCreate(user)) {
    return (
      <div className="alert alert-danger m-3">
        Only authorized staff members can create CUR applications.
      </div>
    );
  }
  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="alert alert-danger m-3">
        {loadError} <Link to={CUR_BASE}>Back to Dashboard</Link>
      </div>
    );
  }
  if (!isNew && !canEditForm(app, user)) {
    return (
      <div className="alert alert-warning m-3">
        This application cannot be edited in its current state ({app?.status}) or belongs to another staff member.{' '}
        <Link to={`${CUR_BASE}/view/${id}`}>View Application</Link>
      </div>
    );
  }

  const isCorrection = app?.status === STATUS.CORRECTION_REQUIRED;
  const stepProps = { form, update, errors, disabled: saving };

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">
            {app?.referenceNo ? `CUR Application ${app.referenceNo}` : 'New CUR Application'}
          </h4>
          <small className="text-muted">
            {isCorrection
              ? 'Correction Required — update details/documents and resubmit for verification'
              : 'Five-step Customs Registration intake form'}
          </small>
        </div>
        <Link to={CUR_BASE} className="btn btn-outline-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>

      {isCorrection && app.review?.remarks && (
        <div className="alert alert-warning" role="alert">
          <strong>Correction Remarks:</strong> {app.review.remarks}
        </div>
      )}

      <StepIndicator
        current={step}
        completed={completedSteps}
        allowJumpAll={!isNew}
        onSelect={(targetStep) => {
          setErrors({});
          setNotice(null);
          setStep(targetStep);
        }}
      />

      {notice && (
        <div className={`alert alert-${notice.type}`} role="alert">
          {notice.text}
        </div>
      )}

      <div className="card">
        <div className="card-body">
          {step === 1 && <Step1ApplicantBusiness {...stepProps} />}
          {step === 2 && <Step2ProprietorsDirectors {...stepProps} />}
          {step === 3 && <Step3TaxBank {...stepProps} />}
          {step === 4 && (
            <Step4Documents
              {...stepProps}
              user={user}
              ensureApplication={ensureApplication}
              onDocumentsSynced={handleDocumentsSynced}
            />
          )}
          {step === 5 && <Step5FeePayment {...stepProps} />}
        </div>

        <div className="card-footer d-flex justify-content-between flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={step === 1 || saving}
            onClick={() => {
              setErrors({});
              setNotice(null);
              setStep(step - 1);
            }}
          >
            Back
          </button>

          <div className="d-flex gap-2 flex-wrap">
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={saving}
              onClick={handleSaveDraft}
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>

            {step < STEPS.length ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={handleNext}
              >
                {saving ? 'Saving...' : 'Next'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                disabled={saving}
                onClick={handleSubmit}
              >
                {saving
                  ? 'Submitting...'
                  : isCorrection
                    ? 'Resubmit for Verification'
                    : 'Submit for Verification'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
