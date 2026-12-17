import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import Form13StatusBadge from "../components/Form13StatusBadge.jsx";
import Step1CompanyDetails from "./steps/Step1CompanyDetails.jsx";
import Step2AddressChange from "./steps/Step2AddressChange.jsx";
import Step3DirectorSecretary from "./steps/Step3DirectorSecretary.jsx";
import Step4PresenterInfo from "./steps/Step4PresenterInfo.jsx";
import Step5Documents from "./steps/Step5Documents.jsx";
import Step6ReviewSubmit from "./steps/Step6ReviewSubmit.jsx";
import {
  FORM13_STEPS,
  getIncompletePriorStep,
  getTodayIsoDate,
  validateForm13Step6,
  validateStepByNumber,
} from "../utils/form13Validation.js";
import {
  loadForm13Application,
  saveForm13Application,
} from "../utils/form13Storage.js";

const STEP_META = {
  1: {
    title: "Company Details",
    subtitle: "Enter the registered company details for this Form 13 notice.",
  },
  2: {
    title: "Address Change",
    subtitle:
      "Specify the new registered office address and effective date of change.",
  },
  3: {
    title: "Director / Secretary",
    subtitle: "Provide details of the signing Director or Company Secretary.",
  },
  4: {
    title: "Presenter Information",
    subtitle:
      "Enter contact and identification details of the person submitting Form 13.",
  },
  5: {
    title: "Documents",
    subtitle:
      "Upload supporting documents in PDF, JPG, or PNG format (max 5MB each).",
  },
  6: {
    title: "Review & Submit",
    subtitle:
      "Verify all entered details, confirm the declaration, and submit Form 13.",
  },
};

export default function Form13Wizard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [formData, setFormData] = useState({
    submissionDate: getTodayIsoDate(),
  });
  const [documents, setDocuments] = useState({});
  const [docMeta, setDocMeta] = useState({ refNo: "", status: "Draft" });
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);

  const formDataRef = useRef(formData);
  const documentsRef = useRef(documents);
  const autoSaveTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);

  const stepParam = searchParams.get("step");
  const activeStepNumber =
    (stepParam && FORM13_STEPS.find((s) => s.key === stepParam)?.number) ||
    currentStep;

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      setLoading(true);
      setLoadError("");
      try {
        const record = await loadForm13Application(id);
        if (cancelled) return;
        const loadedFormData = {
          submissionDate: getTodayIsoDate(),
          ...(record?.formData || {}),
        };
        const loadedDocs = record?.documents || {};
        formDataRef.current = loadedFormData;
        documentsRef.current = loadedDocs;

        setDocMeta({
          refNo: record?.refNo || id,
          status: record?.status || "Draft",
        });
        setFormData(loadedFormData);
        setDocuments(loadedDocs);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.message || "Failed to load Form 13 application.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRecord();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  function showToast(message, type = "info") {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3400);
  }

  async function persistApplication(extraFields = {}) {
    if (!id) return { cloudSynced: false };
    const payload = {
      refNo: docMeta.refNo || id,
      status: docMeta.status || "Draft",
      formData: formDataRef.current,
      documents: documentsRef.current,
      companyName: formDataRef.current.companyName || "",
      companyRegNo: formDataRef.current.companyRegNo || "",
      effectiveDate: formDataRef.current.effectiveDate || "",
      ...extraFields,
    };
    return saveForm13Application(id, payload);
  }

  function scheduleAutoSave() {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      persistApplication().catch(() => {});
    }, 700);
  }

  function handleFieldChange(field, value) {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      formDataRef.current = next;
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    scheduleAutoSave();
  }

  function handleFieldsChange(updates) {
    setFormData((prev) => {
      const next = { ...prev, ...updates };
      formDataRef.current = next;
      return next;
    });
    setErrors((prev) => {
      const copy = { ...prev };
      for (const key of Object.keys(updates)) {
        delete copy[key];
      }
      return copy;
    });
    scheduleAutoSave();
  }

  function handleDocumentUploaded(slotKey, docRecord) {
    setDocuments((prev) => {
      const next = { ...prev, [slotKey]: docRecord };
      documentsRef.current = next;
      return next;
    });
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[slotKey];
      return copy;
    });
  }

  function goToStep(stepNumber) {
    const clamped = Math.max(1, Math.min(FORM13_STEPS.length, stepNumber));
    setCurrentStep(clamped);
    const stepObj = FORM13_STEPS.find((s) => s.number === clamped);
    if (stepObj) setSearchParams({ step: stepObj.key });
  }

  function handleStepChipClick(targetStep) {
    if (targetStep <= activeStepNumber) {
      setErrors({});
      goToStep(targetStep);
      return;
    }

    const incomplete = getIncompletePriorStep(
      targetStep,
      formDataRef.current,
      documentsRef.current
    );
    if (incomplete) {
      setErrors(incomplete.errors);
      goToStep(incomplete.step);
      showToast(
        `Please complete required fields in Step ${incomplete.step} before proceeding.`,
        "error"
      );
      return;
    }

    setErrors({});
    persistApplication().catch(() => {});
    goToStep(targetStep);
  }

  function handlePrevious() {
    if (activeStepNumber > 1) {
      setErrors({});
      goToStep(activeStepNumber - 1);
    }
  }

  function handleNext() {
    const stepErrors = validateStepByNumber(
      activeStepNumber,
      formDataRef.current,
      documentsRef.current
    );
    setErrors(stepErrors);

    if (Object.keys(stepErrors).length > 0) {
      const firstMessage = Object.values(stepErrors)[0];
      showToast(
        firstMessage || "Please complete required fields before continuing.",
        "error"
      );
      return;
    }

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    persistApplication().catch(() => {});

    if (activeStepNumber < FORM13_STEPS.length) {
      goToStep(activeStepNumber + 1);
    }
  }

  async function handleSaveDraft() {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    setSaving(true);
    try {
      const nextStatus = docMeta.status === "Approved" ? "Approved" : "Draft";
      const { cloudSynced } = await persistApplication({ status: nextStatus });
      setDocMeta((prev) => ({ ...prev, status: nextStatus }));
      showToast(
        cloudSynced ? "Draft saved" : "Draft saved locally",
        "success"
      );
    } catch (err) {
      showToast(
        err?.message || "Saved locally (cloud sync delayed)",
        "info"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleFinalSubmit() {
    const allErrors = validateForm13Step6(
      formDataRef.current,
      documentsRef.current
    );
    setErrors(allErrors);

    if (Object.keys(allErrors).length > 0) {
      const incomplete = getIncompletePriorStep(
        6,
        formDataRef.current,
        documentsRef.current
      );
      if (incomplete) {
        goToStep(incomplete.step);
        setErrors(incomplete.errors);
        showToast(
          `Please complete Step ${incomplete.step} before submitting.`,
          "error"
        );
      } else {
        const firstMessage = Object.values(allErrors)[0];
        showToast(firstMessage || "Please accept the declaration.", "error");
      }
      return;
    }

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    setSubmitting(true);

    const submissionDate =
      formDataRef.current.submissionDate || getTodayIsoDate();
    const updatedFormData = {
      ...formDataRef.current,
      submissionDate,
    };
    formDataRef.current = updatedFormData;
    setFormData(updatedFormData);

    try {
      await persistApplication({
        status: "Pending Review",
        submittedAt: Date.now(),
        formData: updatedFormData,
      });
    } catch {
      // Local storage is already persisted
    } finally {
      setSubmitting(false);
    }

    navigate("/", {
      state: {
        flash: `Form 13 (${docMeta.refNo || id}) submitted successfully. Status: Pending Review.`,
      },
    });
  }

  const activeStepObj =
    FORM13_STEPS.find((s) => s.number === activeStepNumber) || FORM13_STEPS[0];
  const activeStepMeta = STEP_META[activeStepNumber] || STEP_META[1];
  const progressPct = Math.round(
    (activeStepNumber / FORM13_STEPS.length) * 100
  );

  function renderStepContent() {
    switch (activeStepNumber) {
      case 1:
        return (
          <Step1CompanyDetails
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldBlur={scheduleAutoSave}
            errors={errors}
          />
        );
      case 2:
        return (
          <Step2AddressChange
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldsChange={handleFieldsChange}
            onFieldBlur={scheduleAutoSave}
            errors={errors}
          />
        );
      case 3:
        return (
          <Step3DirectorSecretary
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldBlur={scheduleAutoSave}
            errors={errors}
          />
        );
      case 4:
        return (
          <Step4PresenterInfo
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldBlur={scheduleAutoSave}
            errors={errors}
          />
        );
      case 5:
        return (
          <Step5Documents
            applicationId={id}
            documents={documents}
            onDocumentUploaded={handleDocumentUploaded}
            errors={errors}
            showToast={showToast}
          />
        );
      case 6:
        return (
          <Step6ReviewSubmit
            applicationId={id}
            refNo={docMeta.refNo}
            status={docMeta.status}
            formData={formData}
            documents={documents}
            onFieldChange={handleFieldChange}
            onFieldBlur={scheduleAutoSave}
            onEditStep={(stepNum) => {
              setErrors({});
              goToStep(stepNum);
            }}
            errors={errors}
            showToast={showToast}
          />
        );
      default:
        return null;
    }
  }

  return (
    <Layout
      activeItem={`form13-${activeStepObj.key}`}
      onSelectSection={(key) => {
        const matched = FORM13_STEPS.find((s) => `form13-${s.key}` === key);
        if (matched) {
          handleStepChipClick(matched.number);
        }
      }}
    >
      <div className="form13-root">
        {toast && (
          <div className="flash-wrap">
            <div className={`flash ${toast.type}`}>
              <span>{toast.message}</span>
              <button
                type="button"
                aria-label="Close message"
                onClick={() => setToast(null)}
              >
                &times;
              </button>
            </div>
          </div>
        )}

        <div className="page-heading">
          <div>
            <h1>Form 13 &ndash; Notice of Change of Registered Office Address</h1>
            <p className="muted">Reference: {docMeta.refNo || id}</p>
          </div>
          <Form13StatusBadge status={docMeta.status} />
        </div>

        <div
          className="steps step-scroll"
          role="tablist"
          aria-label="Form 13 Wizard Steps"
        >
          {FORM13_STEPS.map((step) => {
            const isCurrent = step.number === activeStepNumber;
            const isDone = step.number < activeStepNumber;
            const stateClass = isCurrent
              ? "step-chip active"
              : isDone
                ? "step-chip done"
                : "step-chip";

            return (
              <button
                key={step.key}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                className={stateClass}
                onClick={() => handleStepChipClick(step.number)}
              >
                {step.number}. {step.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="glass form-shell">
            <p className="muted">Loading Form 13 application...</p>
          </div>
        ) : loadError ? (
          <div className="notice">{loadError}</div>
        ) : (
          <div className="glass form-shell">
            <div className="form-topline">
              <div>
                <div className="eyebrow">
                  Step {activeStepNumber} of {FORM13_STEPS.length}
                </div>
                <h2>{activeStepMeta.title}</h2>
                <p>{activeStepMeta.subtitle}</p>
              </div>
              <div className="form-progress">
                <strong>{progressPct}% Complete</strong>
                <div className="progress">
                  <div style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>

            {renderStepContent()}

            <div className="form-actions">
              <button
                type="button"
                className="btn"
                onClick={handlePrevious}
                disabled={activeStepNumber === 1 || saving || submitting}
              >
                Previous
              </button>
              <div className="row">
                <button
                  type="button"
                  className="btn"
                  onClick={handleSaveDraft}
                  disabled={saving || submitting}
                >
                  {saving ? "Saving..." : "Save Draft"}
                </button>
                {activeStepNumber < FORM13_STEPS.length ? (
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={handleNext}
                    disabled={saving || submitting}
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={handleFinalSubmit}
                    disabled={saving || submitting}
                  >
                    {submitting ? "Submitting..." : "Submit Form 13"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
