import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Save,
  Send,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthReadinessBanner from '../components/AuthReadinessBanner.jsx';
import DocumentChecklistSection from '../components/DocumentChecklistSection.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  BUSINESS_CATEGORIES,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  createInitialPayment,
} from '../constants/categories.js';
import { createInitialChecklist } from '../constants/checklist.js';
import { ITFB_STATUS } from '../constants/statuses.js';
import { isEditableStatus } from '../constants/workflow.js';
import {
  validateForDraft,
  validateForSubmission,
  validateStep1Owner,
  validateStep2Business,
  validateStep3ChecklistAndPayment,
} from '../utils/validators.js';
import { formatCurrencyLkr } from '../utils/formatters.js';
import {
  createDraftApplication,
  getApplicationById,
  saveDraftApplication,
  submitApplication,
} from '../services/applicationService.js';
import {
  formatFirebaseError,
  isFirebaseConfigured,
  isPermissionDeniedError,
} from '../firebase.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

const FORM_STEPS = [
  { num: 1, title: 'Owner Information', subtitle: 'Full name & NIC details' },
  { num: 2, title: 'Business & DS Details', subtitle: 'Business & DS registration' },
  { num: 3, title: 'Documents & Payment', subtitle: 'Checklist & payment metadata' },
  { num: 4, title: 'Review & Submit', subtitle: 'Verify before submission' },
];

function createEmptyForm() {
  return {
    ownerFullName: '',
    ownerNic: '',
    ownerNicDetails: '',
    ownerPhone: '',
    ownerEmail: '',
    ownerAddress: '',
    businessName: '',
    businessCategory: '',
    dsRegistrationNumber: '',
    dsDivision: '',
    businessAddress: '',
    commencementDate: '',
    businessNature: '',
    businessContact: '',
    businessEmail: '',
    documentChecklist: createInitialChecklist(),
    supportingNotes: '',
    payment: createInitialPayment(),
    resubmissionNotes: '',
  };
}

export default function ApplicationFormPage({ metrics }) {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(createEmptyForm);
  const [existingApp, setExistingApp] = useState(null);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [loadError, setLoadError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditMode) {
      setForm(createEmptyForm());
      setExistingApp(null);
      setLoadingRecord(false);
      setLoadError(null);
      return;
    }

    if (!isFirebaseConfigured) {
      setLoadingRecord(false);
      return;
    }

    let cancelled = false;
    setLoadingRecord(true);
    getApplicationById(id)
      .then((docData) => {
        if (cancelled) return;
        if (!docData) {
          setLoadError('Application record was not found.');
          setExistingApp(null);
        } else {
          setExistingApp(docData);
          setForm({
            ownerFullName: docData.ownerFullName,
            ownerNic: docData.ownerNic,
            ownerNicDetails: docData.ownerNicDetails,
            ownerPhone: docData.ownerPhone,
            ownerEmail: docData.ownerEmail,
            ownerAddress: docData.ownerAddress,
            businessName: docData.businessName,
            businessCategory: docData.businessCategory,
            dsRegistrationNumber: docData.dsRegistrationNumber,
            dsDivision: docData.dsDivision,
            businessAddress: docData.businessAddress,
            commencementDate: docData.commencementDate,
            businessNature: docData.businessNature,
            businessContact: docData.businessContact,
            businessEmail: docData.businessEmail,
            documentChecklist: docData.documentChecklist,
            supportingNotes: docData.supportingNotes,
            payment: docData.payment,
            resubmissionNotes: '',
          });
        }
        setLoadingRecord(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPermissionDenied(isPermissionDeniedError(err));
        setLoadError(formatFirebaseError(err));
        setLoadingRecord(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const updatePaymentField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      payment: {
        ...prev.payment,
        [key]: value,
      },
    }));
  };

  const validateCurrentStep = (targetStep) => {
    let stepErrors = {};
    if (targetStep === 1) stepErrors = validateStep1Owner(form);
    if (targetStep === 2) stepErrors = validateStep2Business(form);
    if (targetStep === 3) stepErrors = validateStep3ChecklistAndPayment(form);
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handleStepClick = (targetStep) => {
    if (targetStep <= step) {
      setErrors({});
      setStep(targetStep);
      return;
    }
    if (validateCurrentStep(step)) {
      setStep(targetStep);
    }
  };

  const handleSaveDraft = async () => {
    const draftErrors = validateForDraft(form);
    if (Object.keys(draftErrors).length > 0) {
      setErrors(draftErrors);
      showError(Object.values(draftErrors)[0], 'Draft Validation');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode) {
        const res = await saveDraftApplication(id, form, user);
        showSuccess(
          `Saved changes to ${res.referenceNumber}.`,
          'Draft Saved'
        );
        navigate(`/applications/${res.id}`);
      } else {
        const res = await createDraftApplication(form, user);
        showSuccess(
          `Created Draft ${res.referenceNumber}.`,
          'Draft Created'
        );
        navigate(`/applications/${res.id}`);
      }
    } catch (err) {
      setPermissionDenied(isPermissionDeniedError(err));
      showError(formatFirebaseError(err), 'Save Draft Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitApplication = async () => {
    const allErrors = validateForSubmission(form);
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      const step1Errs = validateStep1Owner(form);
      const step2Errs = validateStep2Business(form);
      if (Object.keys(step1Errs).length > 0) setStep(1);
      else if (Object.keys(step2Errs).length > 0) setStep(2);
      else setStep(3);

      showError(Object.values(allErrors)[0], 'Validation Required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitApplication(isEditMode ? id : null, form, user);
      showSuccess(
        res.isResubmission
          ? `Application ${res.referenceNumber} resubmitted for verification.`
          : `Application ${res.referenceNumber} submitted for verification.`,
        res.isResubmission ? 'Application Resubmitted' : 'Application Submitted'
      );
      navigate(`/applications/${res.id}`);
    } catch (err) {
      setPermissionDenied(isPermissionDeniedError(err));
      showError(formatFirebaseError(err), 'Submission Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const categoryOptions = Array.from(
    new Set([
      ...BUSINESS_CATEGORIES,
      ...(form.businessCategory ? [form.businessCategory] : []),
    ])
  );

  const isCorrectionMode =
    existingApp?.status === ITFB_STATUS.CORRECTION_REQUIRED;
  const lockedFromEditing =
    existingApp && !isEditableStatus(existingApp.status);

  return (
    <AppLayout
      title={
        isEditMode
          ? `Edit Application ${existingApp?.referenceNumber || ''}`
          : 'New ITFB Application'
      }
      subtitle="Multi-step business tax file registration workflow"
      metrics={metrics}
    >
      <AuthReadinessBanner
        firestoreError={loadError}
        isPermissionDenied={permissionDenied}
      />

      <div className="mb-3">
        <Link
          to={isEditMode ? `/applications/${id}` : '/'}
          className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          Back
        </Link>
      </div>

      {loadingRecord ? (
        <div className="scbc-panel p-4 small text-muted">
          Loading application data from Firestore...
        </div>
      ) : lockedFromEditing ? (
        <div className="scbc-panel p-4">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div>
              <h6 className="fw-semibold mb-1">
                Application Editing Locked ({existingApp.referenceNumber})
              </h6>
              <p className="small text-muted mb-0">
                Only applications in <strong>Draft</strong> or{' '}
                <strong>Correction Required</strong> status can be edited.
              </p>
            </div>
            <div className="d-flex align-items-center gap-2">
              <StatusBadge status={existingApp.status} />
              <Link
                to={`/applications/${existingApp.id}`}
                className="btn btn-sm btn-scbc-cyan"
              >
                View Application Details
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {isCorrectionMode && (
            <div className="scbc-alert-warning p-3 mb-4">
              <div className="d-flex align-items-start gap-2">
                <AlertTriangle size={18} className="text-warning flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-semibold">
                    Correction Required — Reviewer Remarks
                  </div>
                  <div className="small mt-1">
                    {existingApp.correctionRemarks ||
                      'Reviewer returned this application for updates.'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stepper */}
          <div className="scbc-stepper mb-4">
            {FORM_STEPS.map((s) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => handleStepClick(s.num)}
                  className={`scbc-step-pill ${isActive ? 'active' : ''} ${
                    isDone ? 'completed' : ''
                  }`}
                >
                  <span className="scbc-step-num">
                    {isDone ? <Check size={14} /> : s.num}
                  </span>
                  <div className="min-w-0">
                    <div className="fw-semibold small text-truncate">{s.title}</div>
                    <div
                      className="text-muted text-truncate"
                      style={{ fontSize: '0.72rem' }}
                    >
                      {s.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Step Card */}
          <div className="scbc-panel">
            <div className="scbc-panel-header">
              <div>
                <h6 className="mb-0 fw-semibold">
                  Step {step}: {FORM_STEPS[step - 1].title}
                </h6>
                <div className="small text-muted">
                  {existingApp
                    ? `Reference: ${existingApp.referenceNumber} · Status: ${existingApp.status}`
                    : 'Reference number will be allocated from counters/itfb_YYYY on save or submit'}
                </div>
              </div>
              {existingApp && <StatusBadge status={existingApp.status} />}
            </div>

            <div className="scbc-panel-body">
              {errors.general && (
                <div className="scbc-alert-danger p-3 mb-3 small">
                  {errors.general}
                </div>
              )}

              {/* STEP 1 */}
              {step === 1 && (
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">
                      Owner Full Name <span className="text-warning">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Full legal name of business owner"
                      value={form.ownerFullName}
                      onChange={(e) =>
                        updateField('ownerFullName', e.target.value)
                      }
                    />
                    {errors.ownerFullName && (
                      <div className="text-danger small mt-1">
                        {errors.ownerFullName}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">
                      Owner NIC Number <span className="text-warning">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 901234567V or 199012345678"
                      value={form.ownerNic}
                      onChange={(e) => updateField('ownerNic', e.target.value)}
                    />
                    {errors.ownerNic && (
                      <div className="text-danger small mt-1">
                        {errors.ownerNic}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">NIC Details / Issue Info</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Issue date, format notes, or NIC remarks (optional)"
                      value={form.ownerNicDetails}
                      onChange={(e) =>
                        updateField('ownerNicDetails', e.target.value)
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Owner Contact Number</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 0771234567 (optional)"
                      value={form.ownerPhone}
                      onChange={(e) => updateField('ownerPhone', e.target.value)}
                    />
                    {errors.ownerPhone && (
                      <div className="text-danger small mt-1">
                        {errors.ownerPhone}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Owner Email</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="owner@example.com (optional)"
                      value={form.ownerEmail}
                      onChange={(e) => updateField('ownerEmail', e.target.value)}
                    />
                    {errors.ownerEmail && (
                      <div className="text-danger small mt-1">
                        {errors.ownerEmail}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Owner Address</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Residential address (optional)"
                      value={form.ownerAddress}
                      onChange={(e) =>
                        updateField('ownerAddress', e.target.value)
                      }
                    />
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">
                      Business Name <span className="text-warning">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Registered business name"
                      value={form.businessName}
                      onChange={(e) =>
                        updateField('businessName', e.target.value)
                      }
                    />
                    {errors.businessName && (
                      <div className="text-danger small mt-1">
                        {errors.businessName}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">
                      DS Registration Number <span className="text-warning">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Divisional Secretariat registration number"
                      value={form.dsRegistrationNumber}
                      onChange={(e) =>
                        updateField('dsRegistrationNumber', e.target.value)
                      }
                    />
                    {errors.dsRegistrationNumber && (
                      <div className="text-danger small mt-1">
                        {errors.dsRegistrationNumber}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Business Category</label>
                    <select
                      className="form-select"
                      value={form.businessCategory}
                      onChange={(e) =>
                        updateField('businessCategory', e.target.value)
                      }
                    >
                      <option value="">Select category (optional)</option>
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">DS Division</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Divisional Secretariat division (optional)"
                      value={form.dsDivision}
                      onChange={(e) => updateField('dsDivision', e.target.value)}
                    />
                  </div>

                  <div className="col-md-8">
                    <label className="form-label">Business Address</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Principal place of business (optional)"
                      value={form.businessAddress}
                      onChange={(e) =>
                        updateField('businessAddress', e.target.value)
                      }
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Commencement Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={form.commencementDate}
                      onChange={(e) =>
                        updateField('commencementDate', e.target.value)
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Principal Business Activity</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nature of business activity (optional)"
                      value={form.businessNature}
                      onChange={(e) =>
                        updateField('businessNature', e.target.value)
                      }
                    />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Business Contact</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Optional"
                      value={form.businessContact}
                      onChange={(e) =>
                        updateField('businessContact', e.target.value)
                      }
                    />
                    {errors.businessContact && (
                      <div className="text-danger small mt-1">
                        {errors.businessContact}
                      </div>
                    )}
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Business Email</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Optional"
                      value={form.businessEmail}
                      onChange={(e) =>
                        updateField('businessEmail', e.target.value)
                      }
                    />
                    {errors.businessEmail && (
                      <div className="text-danger small mt-1">
                        {errors.businessEmail}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="d-flex flex-column gap-4">
                  <DocumentChecklistSection
                    checklist={form.documentChecklist}
                    mode="edit"
                    errors={errors}
                    onChange={(nextChecklist) =>
                      updateField('documentChecklist', nextChecklist)
                    }
                  />

                  <div>
                    <label className="form-label">Supporting Information / Notes</label>
                    <textarea
                      rows={2}
                      className="form-control"
                      placeholder="Any additional supporting details for verification (optional)"
                      value={form.supportingNotes}
                      onChange={(e) =>
                        updateField('supportingNotes', e.target.value)
                      }
                    />
                  </div>

                  <div className="scbc-panel-secondary p-3">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                      <div>
                        <h6 className="mb-0 fw-semibold">
                          Payment Information (If Applicable)
                        </h6>
                        <div className="small text-muted">
                          Record fee applicability and receipt details if relevant.
                        </div>
                      </div>
                      <div className="form-check form-switch">
                        <input
                          id="formPaymentApplicable"
                          type="checkbox"
                          className="form-check-input"
                          checked={Boolean(form.payment?.applicable)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setForm((prev) => ({
                              ...prev,
                              payment: {
                                ...prev.payment,
                                applicable: checked,
                                status: checked
                                  ? prev.payment.status === 'Not Required'
                                    ? 'Pending'
                                    : prev.payment.status
                                  : 'Not Required',
                              },
                            }));
                          }}
                        />
                        <label
                          htmlFor="formPaymentApplicable"
                          className="form-check-label small fw-medium"
                        >
                          Payment Applicable
                        </label>
                      </div>
                    </div>

                    {form.payment?.applicable && (
                      <div className="row g-3">
                        <div className="col-md-4">
                          <label className="form-label">Payment Status</label>
                          <select
                            className="form-select"
                            value={form.payment.status}
                            onChange={(e) =>
                              updatePaymentField('status', e.target.value)
                            }
                          >
                            {PAYMENT_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Amount (LKR)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control"
                            value={form.payment.amount}
                            onChange={(e) =>
                              updatePaymentField('amount', e.target.value)
                            }
                          />
                          {errors.paymentAmount && (
                            <div className="text-danger small mt-1">
                              {errors.paymentAmount}
                            </div>
                          )}
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Receipt Number</label>
                          <input
                            type="text"
                            className="form-control"
                            value={form.payment.receiptNumber}
                            onChange={(e) =>
                              updatePaymentField('receiptNumber', e.target.value)
                            }
                          />
                          {errors.paymentReceiptNumber && (
                            <div className="text-danger small mt-1">
                              {errors.paymentReceiptNumber}
                            </div>
                          )}
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Payment Date</label>
                          <input
                            type="date"
                            className="form-control"
                            value={form.payment.paymentDate}
                            onChange={(e) =>
                              updatePaymentField('paymentDate', e.target.value)
                            }
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Payment Method</label>
                          <select
                            className="form-select"
                            value={form.payment.paymentMethod}
                            onChange={(e) =>
                              updatePaymentField('paymentMethod', e.target.value)
                            }
                          >
                            <option value="">Select method</option>
                            {PAYMENT_METHOD_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: Review & Submission */}
              {step === 4 && (
                <div className="d-flex flex-column gap-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="scbc-panel-secondary p-3 h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="mb-0 fw-semibold">Owner Information</h6>
                          <button
                            type="button"
                            className="btn btn-sm btn-link p-0"
                            onClick={() => setStep(1)}
                          >
                            Edit
                          </button>
                        </div>
                        <div className="small">
                          <div>
                            <strong>Full Name:</strong> {form.ownerFullName || '—'}
                          </div>
                          <div>
                            <strong>NIC:</strong> {form.ownerNic || '—'}
                          </div>
                          <div>
                            <strong>NIC Details:</strong>{' '}
                            {form.ownerNicDetails || '—'}
                          </div>
                          <div>
                            <strong>Contact:</strong> {form.ownerPhone || '—'}
                          </div>
                          <div>
                            <strong>Email:</strong> {form.ownerEmail || '—'}
                          </div>
                          <div>
                            <strong>Address:</strong> {form.ownerAddress || '—'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="scbc-panel-secondary p-3 h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="mb-0 fw-semibold">
                            Business & DS Registration
                          </h6>
                          <button
                            type="button"
                            className="btn btn-sm btn-link p-0"
                            onClick={() => setStep(2)}
                          >
                            Edit
                          </button>
                        </div>
                        <div className="small">
                          <div>
                            <strong>Business Name:</strong>{' '}
                            {form.businessName || '—'}
                          </div>
                          <div>
                            <strong>DS Reg Number:</strong>{' '}
                            {form.dsRegistrationNumber || '—'}
                          </div>
                          <div>
                            <strong>Category:</strong>{' '}
                            {form.businessCategory || '—'}
                          </div>
                          <div>
                            <strong>DS Division:</strong> {form.dsDivision || '—'}
                          </div>
                          <div>
                            <strong>Address:</strong>{' '}
                            {form.businessAddress || '—'}
                          </div>
                          <div>
                            <strong>Commencement:</strong>{' '}
                            {form.commencementDate || '—'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="scbc-panel-secondary p-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="mb-0 fw-semibold">
                        Supporting Checklist & Payment
                      </h6>
                      <button
                        type="button"
                        className="btn btn-sm btn-link p-0"
                        onClick={() => setStep(3)}
                      >
                        Edit
                      </button>
                    </div>
                    <div className="row g-2 small">
                      <div className="col-md-6">
                        <strong>Owner NIC Copy:</strong>{' '}
                        {form.documentChecklist.ownerNicCopy?.provided
                          ? 'Confirmed'
                          : 'Not Confirmed'}
                      </div>
                      <div className="col-md-6">
                        <strong>DS Registration Certificate:</strong>{' '}
                        {form.documentChecklist.dsRegistrationCertificate?.provided
                          ? 'Confirmed'
                          : 'Not Confirmed'}
                      </div>
                      <div className="col-12 mt-2">
                        <strong>Payment:</strong>{' '}
                        {form.payment?.applicable
                          ? `${form.payment.status} · ${formatCurrencyLkr(
                              form.payment.amount
                            )}${
                              form.payment.receiptNumber
                                ? ` · Receipt: ${form.payment.receiptNumber}`
                                : ''
                            }`
                          : 'Not Applicable'}
                      </div>
                    </div>
                  </div>

                  {isCorrectionMode && (
                    <div>
                      <label className="form-label">
                        Resubmission Notes (Optional)
                      </label>
                      <textarea
                        rows={2}
                        className="form-control"
                        placeholder="Summarize corrections applied for the reviewer..."
                        value={form.resubmissionNotes}
                        onChange={(e) =>
                          updateField('resubmissionNotes', e.target.value)
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="scbc-panel-header border-top border-bottom-0">
              <div className="d-flex align-items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    className="btn btn-scbc-outline d-inline-flex align-items-center gap-1"
                    onClick={() => setStep((s) => s - 1)}
                    disabled={submitting}
                  >
                    <ArrowLeft size={15} />
                    Previous
                  </button>
                )}
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-scbc-outline d-inline-flex align-items-center gap-1"
                  onClick={handleSaveDraft}
                  disabled={submitting}
                >
                  <Save size={15} />
                  {submitting
                    ? 'Saving...'
                    : isCorrectionMode
                      ? 'Save Corrections'
                      : isEditMode
                        ? 'Save Draft'
                        : 'Create Draft'}
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    className="btn btn-scbc-cyan d-inline-flex align-items-center gap-1"
                    onClick={handleNext}
                    disabled={submitting}
                  >
                    Next Step
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-scbc-emerald d-inline-flex align-items-center gap-1"
                    onClick={handleSubmitApplication}
                    disabled={submitting}
                  >
                    <Send size={15} />
                    {submitting
                      ? 'Submitting...'
                      : isCorrectionMode
                        ? 'Resubmit Application'
                        : 'Submit Application'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
