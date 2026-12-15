import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import StepIndicator from "../components/StepIndicator.jsx";
import Step1Client from "../components/form/Step1Client.jsx";
import Step2Details from "../components/form/Step2Details.jsx";
import Step3Documents from "../components/form/Step3Documents.jsx";
import Step4ReviewSubmit from "../components/form/Step4ReviewSubmit.jsx";
import { F20_BASE, STATUS, STEPS } from "../constants/f20Constants.js";
import useF20Applications from "../hooks/useF20Applications.js";
import useF20User from "../hooks/useF20User.js";
import {
  createApplication,
  getApplication,
  newApplicationId,
  saveDraft,
  submitApplication,
  updateDocuments,
} from "../services/f20Service.js";
import { emptyForm, toFormState } from "../utils/formModel.js";
import { setIn } from "../utils/objectPath.js";
import {
  findPotentialDuplicates,
  validateForSubmit,
  validateStep,
} from "../utils/validation.js";
import { canCreate, canEditForm } from "../utils/workflow.js";

export default function F20Form() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useF20User();
  const { apps } = useF20Applications(user);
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

  useEffect(() => {
    if (isNew) return;
    getApplication(id)
      .then((a) => {
        if (!a) {
          setLoadError("F20 application not found.");
        } else {
          const loaded = toFormState(a);
          appRefObj.current = a;
          setApp(a);
          setForm(loaded);
          setDone(
            [1, 2, 3].filter(
              (n) => Object.keys(validateStep(n, loaded)).length === 0,
            ),
          );
        }
      })
      .catch(() => setLoadError("You do not have access to this application."))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const duplicates = useMemo(
    () => findPotentialDuplicates(apps, form, appId),
    [apps, form, appId],
  );
  const validationSummary = useMemo(() => validateForSubmit(form), [form]);

  const update = (path, value) => {
    setForm((f) => setIn(f, path, value));
    setErrors((e) => {
      if (!(path in e)) return e;
      const { [path]: _drop, ...rest } = e;
      return rest;
    });
    setNotice(null);
  };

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
    if (currentApp) {
      await saveDraft(currentApp, user, data);
      const updated = await getApplication(appId);
      if (updated) {
        appRefObj.current = updated;
        setApp(updated);
      }
    }
    return appRefObj.current || currentApp;
  };

  const ensureApplication = async () => {
    if (exists.current && (appRefObj.current || app))
      return appRefObj.current || app;
    return persist(form);
  };

  const guard = async (fn) => {
    setSaving(true);
    try {
      await fn();
      return true;
    } catch (e) {
      console.error("F20 operation failed:", e);

      if (e.errors && Object.keys(e.errors).length) {
        setErrors(e.errors);
      }

      setNotice({
        type: "danger",
        text: e.message
          ? `Firebase Error (${e.code || "unknown"}): ${e.message}`
          : "Could not save F20 application.",
      });

      return false;
    } finally {
      setSaving(false);
    }
  };

  const next = async () => {
    const found = step === 3 ? {} : validateStep(step, form);
    setErrors(found);
    if (Object.keys(found).length) {
      setNotice({
        type: "danger",
        text: "Please fix the highlighted fields before continuing.",
      });
      return;
    }
    if (step < STEPS.length && (await guard(() => persist()))) {
      setDone((d) => [...new Set([...d, step])]);
      setStep(step + 1);
      setNotice(null);
      window.scrollTo?.(0, 0);
    }
  };

  const saveDraftOnly = async () => {
    if (!form.client.fullName.trim()) {
      setErrors((prev) => ({
        ...prev,
        "client.fullName":
          "Enter at least the client full name to save a draft.",
      }));
      return;
    }
    if (await guard(() => persist())) {
      setNotice({ type: "success", text: "Draft saved." });
    }
  };

  const onDocumentsChange = async (documents, note) => {
    const prevDocs = form.documents;
    const merged = { ...form, documents };
    setForm(merged);
    const ok = await guard(async () => {
      if (!exists.current) await persist(merged);
      else
        await updateDocuments(appRefObj.current || app, user, documents, note);
    });
    if (!ok) {
      setForm((f) => ({ ...f, documents: prevDocs }));
      throw new Error("Could not save uploaded document metadata.");
    }
  };

  const submit = async () => {
    const check = validateForSubmit(form);
    if (!check.ok) {
      setErrors(check.errors);
      setStep(check.stepsWithErrors[0]);
      setNotice({
        type: "danger",
        text: `Please complete all required fields and supporting documents (step(s): ${check.stepsWithErrors.join(", ")}).`,
      });
      return;
    }
    const ok = await guard(async () => {
      const current = await persist();
      await submitApplication(
        current || (await getApplication(appId)),
        user,
        form,
      );
    });
    if (ok) {
      const msg =
        app?.status === STATUS.CORRECTION
          ? "F20 application resubmitted for administrative review."
          : "F20 application submitted for administrative review.";
      navigate(`${F20_BASE}/${appId}`, { state: { message: msg } });
    }
  };

  if (!user)
    return (
      <div className="alert alert-warning m-3">Please sign in to continue.</div>
    );
  if (isNew && !canCreate(user))
    return (
      <div className="alert alert-danger m-3">
        Only staff members can create F20 applications.
      </div>
    );
  if (loading)
    return (
      <div className="text-center py-5">
        <div className="spinner-border" role="status" />
      </div>
    );
  if (loadError)
    return (
      <div className="alert alert-danger m-3">
        {loadError} <Link to={F20_BASE}>Back to Dashboard</Link>
      </div>
    );
  if (!isNew && !canEditForm(app, user)) {
    return (
      <div className="alert alert-warning m-3">
        This application cannot be edited in status{" "}
        <strong>{app?.status}</strong> or belongs to another staff member.{" "}
        <Link to={`${F20_BASE}/${id}`}>View application</Link>
      </div>
    );
  }

  const stepProps = { form, update, errors, disabled: saving };
  const submitLabel =
    app?.status === STATUS.CORRECTION
      ? "Resubmit Application"
      : "Submit for Review";

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h4 className="mb-0">
          {isNew && !app
            ? "New F20 Application"
            : `F20 Application ${app?.refNo || ""}`}
        </h4>
        <Link to={F20_BASE} className="btn btn-outline-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>

      {app?.status === STATUS.CORRECTION && app.review?.comments && (
        <div className="alert alert-warning">
          <strong>Correction Requested:</strong> {app.review.comments}
        </div>
      )}

      <StepIndicator
        current={step}
        completed={done}
        allowJumpAll={!isNew}
        onSelect={setStep}
      />

      {notice && (
        <div className={`alert alert-${notice.type}`}>{notice.text}</div>
      )}

      <div className="card">
        <div className="card-body">
          {step === 1 && <Step1Client {...stepProps} duplicates={duplicates} />}
          {step === 2 && <Step2Details {...stepProps} />}
          {step === 3 && (
            <Step3Documents
              {...stepProps}
              appId={appId}
              user={user}
              onDocumentsChange={onDocumentsChange}
              ensureApplication={ensureApplication}
            />
          )}
          {step === 4 && (
            <Step4ReviewSubmit
              form={form}
              onJumpStep={setStep}
              duplicates={duplicates}
              validationSummary={validationSummary}
            />
          )}
        </div>

        <div className="card-footer d-flex justify-content-between flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={step === 1 || saving}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>

          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={saving}
              onClick={saveDraftOnly}
            >
              Save Draft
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
                {saving ? "Submitting..." : submitLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
