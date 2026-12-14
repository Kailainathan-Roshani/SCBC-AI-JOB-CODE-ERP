import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import StepIndicator from "../components/StepIndicator.jsx";
import { CRG_BASE, STATUS, STEPS } from "../constants.js";

import Step1Company from "../form/Step1Company.jsx";
import Step2Members from "../form/Step2Members.jsx";
import Step3Directors from "../form/Step3Directors.jsx";
import Step4BeneficialOwners from "../form/Step4BeneficialOwners.jsx";
import Step5Documents from "../form/Step5Documents.jsx";
import Step6Fees from "../form/Step6Fees.jsx";

import useCRGUser from "../hooks/useCRGUser.js";

import {
  createApplication,
  getApplication,
  newApplicationId,
  saveDraft,
  submitForVerification,
  updateDocuments,
} from "../services/crgService.js";

import { emptyForm, toFormState } from "../utils/formModel.js";
import { setIn } from "../utils/objectPath.js";
import { validateForSubmit, validateStep } from "../utils/validation.js";
import { canCreate, canEditForm } from "../utils/workflow.js";

export default function CRGForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useCRGUser();

  const isNew = !id;

  const [newId] = useState(() => (isNew ? newApplicationId() : null));

  const appId = id || newId;
  const exists = useRef(!isNew);
  const appRefObj = useRef(null);

  const [app, setApp] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState([]);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState("");

  const documentsPending = Object.keys(validateStep(5, form)).length > 0;

  useEffect(() => {
    if (isNew) return;

    getApplication(id)
      .then((a) => {
        if (!a) {
          setLoadError("Application not found.");
        } else {
          const loaded = toFormState(a);

          appRefObj.current = a;

          setApp(a);
          setForm(loaded);

          setDone(
            STEPS.map((s) => s.n).filter(
              (n) => Object.keys(validateStep(n, loaded)).length === 0,
            ),
          );
        }
      })
      .catch(() => setLoadError("You do not have access to this application."))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const update = (path, value) => {
    setForm((f) => setIn(f, path, value));

    setErrors((e) => {
      if (!(path in e)) return e;

      const { [path]: _drop, ...rest } = e;
      return rest;
    });

    setNotice(null);
  };

  // Create or update Firebase Draft
  const persist = async (data = form) => {
    if (!exists.current) {
      await createApplication(appId, user, data);

      exists.current = true;

      const created = await getApplication(appId);

      appRefObj.current = created;
      setApp(created);

      return created;
    }

    const currentApp = appRefObj.current || app;

    if (!currentApp) {
      throw new Error("Application could not be loaded.");
    }

    await saveDraft(currentApp, user, data);

    return currentApp;
  };

  const ensureApplication = async () => {
    if (exists.current && (appRefObj.current || app)) {
      return appRefObj.current || app;
    }

    return persist(form);
  };

  // Error handling
  const guard = async (fn) => {
    setSaving(true);

    try {
      await fn();
      return true;
    } catch (e) {
      if (e.errors && Object.keys(e.errors).length) {
        setErrors(e.errors);
      }

      setNotice({
        type: "danger",
        text:
          e.code === "permission-denied"
            ? "Not allowed: you can edit only your own Draft or Correction Required applications."
            : e.message,
      });

      return false;
    } finally {
      setSaving(false);
    }
  };

  // Next step
  // Documents can be skipped during draft preparation
  const next = async () => {
    const found = validateStep(step, form);

    const skipDocuments = step === 5 && Object.keys(found).length > 0;

    setErrors(step === 5 ? {} : found);

    if (step !== 5 && Object.keys(found).length > 0) {
      setNotice({
        type: "danger",
        text: "Please fix the highlighted fields.",
      });

      return;
    }

    if (step < STEPS.length && (await guard(() => persist()))) {
      setDone((d) =>
        skipDocuments ? d.filter((n) => n !== 5) : [...new Set([...d, step])],
      );

      setStep(step + 1);
      setNotice(null);

      window.scrollTo?.(0, 0);
    }
  };

  // Save Draft without requiring documents or payment
  const saveOnly = async () => {
    if (!form.client.name.trim()) {
      setErrors({
        "client.name": "Enter at least the client name to save a draft.",
      });

      return;
    }

    if (await guard(() => persist())) {
      setNotice({
        type: "success",
        text: documentsPending
          ? "Draft saved successfully. Documents Pending."
          : "Draft saved successfully.",
      });
    }
  };

  // Save uploaded document metadata
  const onDocumentsChange = async (documents) => {
    const prevDocuments = form.documents;

    const merged = {
      ...form,
      documents,
    };

    setForm(merged);

    const ok = await guard(async () => {
      if (!exists.current) {
        await persist(merged);
      } else {
        await updateDocuments(appRefObj.current || app, user, documents);
      }
    });

    if (!ok) {
      setForm((f) => ({
        ...f,
        documents: prevDocuments,
      }));

      throw new Error("Could not save uploaded document metadata.");
    }

    setDone((d) =>
      Object.keys(validateStep(5, merged)).length === 0
        ? [...new Set([...d, 5])]
        : d.filter((n) => n !== 5),
    );
  };

  // Final submission retains mandatory validation
  const submit = async () => {
    const check = validateForSubmit(form);

    if (!check.ok) {
      setErrors(check.errors);
      setStep(check.stepsWithErrors[0]);

      setNotice({
        type: "danger",
        text: documentsPending
          ? "Documents Pending. Save your draft and upload the required documents before final submission."
          : `Please complete the required fields (steps: ${check.stepsWithErrors.join(", ")}).`,
      });

      return;
    }

    const ok = await guard(async () => {
      const current = await persist();

      await submitForVerification(
        current || (await getApplication(appId)),
        user,
        form,
      );
    });

    if (ok) {
      navigate(`${CRG_BASE}/${appId}`, {
        state: {
          message: "Application submitted for verification.",
        },
      });
    }
  };

  if (!user) {
    return <div className="alert alert-warning m-3">Please sign in.</div>;
  }

  if (isNew && !canCreate(user)) {
    return (
      <div className="alert alert-danger m-3">
        Only staff can create CRG applications.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" role="status" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="alert alert-danger m-3">
        {loadError} <Link to={CRG_BASE}>Back to dashboard</Link>
      </div>
    );
  }

  if (!isNew && !canEditForm(app, user)) {
    return (
      <div className="alert alert-warning m-3">
        This application can no longer be edited (status: {app?.status}) or it
        belongs to another staff member.{" "}
        <Link to={`${CRG_BASE}/${id}`}>View it</Link>
      </div>
    );
  }

  const stepProps = {
    form,
    update,
    errors,
    disabled: saving,
  };

  return (
    <div className="container-fluid py-3">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          {isNew && !app
            ? "New CRG Application"
            : `CRG Application ${app?.refNo || ""}`}
        </h4>

        <Link to={CRG_BASE} className="btn btn-outline-secondary btn-sm">
          Back to dashboard
        </Link>
      </div>

      {/* Correction notice */}
      {app?.status === STATUS.CORRECTION && app.correctionRemarks && (
        <div className="alert alert-warning">
          <strong>Correction required:</strong> {app.correctionRemarks}
        </div>
      )}

      {/* Step navigation */}
      <StepIndicator
        current={step}
        completed={done}
        allowJumpAll={!isNew}
        onSelect={(n) => {
          if (!saving) {
            setStep(n);
            setErrors({});
            setNotice(null);
          }
        }}
      />

      {/* Save and validation messages */}
      {notice && (
        <div className={`alert alert-${notice.type}`}>{notice.text}</div>
      )}

      {/* Persistent document warning */}
      {step === 6 && documentsPending && (
        <div className="alert alert-warning">
          <strong>Documents Pending</strong>

          <div className="small mt-1">
            Required documents can be uploaded later before final submission.
          </div>
        </div>
      )}

      {/* Form content */}
      <div className="card">
        <div className="card-body">
          {step === 1 && <Step1Company {...stepProps} />}

          {step === 2 && <Step2Members {...stepProps} />}

          {step === 3 && <Step3Directors {...stepProps} />}

          {step === 4 && <Step4BeneficialOwners {...stepProps} />}

          {step === 5 && (
            <Step5Documents
              {...stepProps}
              appId={appId}
              user={user}
              onDocumentsChange={onDocumentsChange}
              ensureApplication={ensureApplication}
            />
          )}

          {step === 6 && (
            <>
              <div className="text-muted small mb-3">
                Fee and payment details can be completed later while the
                application remains a draft.
              </div>

              <Step6Fees {...stepProps} />
            </>
          )}
        </div>

        {/* Form navigation buttons */}
        <div className="card-footer d-flex justify-content-between flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={step === 1 || saving}
            onClick={() => {
              setStep(step - 1);
              setErrors({});
              setNotice(null);
            }}
          >
            Back
          </button>

          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={saving}
              onClick={saveOnly}
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>

            {step < STEPS.length ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={next}
              >
                {saving ? "Saving..." : "Next"}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                disabled={saving}
                onClick={submit}
              >
                {saving ? "Submitting..." : "Submit for Verification"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
