import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Save,
  Send,
} from 'lucide-react';
import ConnectionBanner from '../components/ConnectionBanner.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StepIndicator from '../components/StepIndicator.jsx';
import Step1ClientPeriod from '../components/form/Step1ClientPeriod.jsx';
import Step2TransactionLedger from '../components/form/Step2TransactionLedger.jsx';
import Step3FinancialSummary from '../components/form/Step3FinancialSummary.jsx';
import Step4DocumentsReview from '../components/form/Step4DocumentsReview.jsx';
import {
  DFM_BASE_PATH,
  DFM_STATUS,
  createEmptyDocumentsMap,
  createEmptyRecordDraft,
  createEmptyTransactionRow,
} from '../constants/dfmConstants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatDfmError,
  isDevDocPendingSubmitAllowed,
  isFirebaseConfigured,
} from '../firebase/firebaseConfig.js';
import AppLayout from '../layouts/AppLayout.jsx';
import {
  createDfmDraft,
  getDfmRecordWithTransactions,
  submitDfmRecord,
  updateDfmRecord,
} from '../services/dfmService.js';
import { hydrateTransactionsForForm } from '../utils/financialCalculations.js';
import {
  validateForDraftSave,
  validateForSubmit,
  validateStep1,
  validateStep2,
} from '../utils/validation.js';
import { canEditRecord } from '../utils/workflow.js';

export default function DfmFormPage({ kpis }) {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError, showWarning } = useToast();

  const [recordId, setRecordId] = useState(id || null);
  const [referenceNumber, setReferenceNumber] = useState(null);
  const [recordStatus, setRecordStatus] = useState(DFM_STATUS.DRAFT);
  const [correctionRemarks, setCorrectionRemarks] = useState('');

  const [formData, setFormData] = useState(() => createEmptyRecordDraft());
  const [currentStep, setCurrentStep] = useState(1);
  const [maxVisitedStep, setMaxVisitedStep] = useState(1);

  const [step1Errors, setStep1Errors] = useState({});
  const [step2FormError, setStep2FormError] = useState(null);
  const [step2RowErrors, setStep2RowErrors] = useState({});
  const [docErrors, setDocErrors] = useState([]);

  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const busyLockRef = useRef(false);

  useEffect(() => {
    setRecordId(id || null);
    if (!id) {
      setFormData(createEmptyRecordDraft());
      setReferenceNumber(null);
      setRecordStatus(DFM_STATUS.DRAFT);
      setCorrectionRemarks('');
      setCurrentStep(1);
      setMaxVisitedStep(1);
      setLoadingRecord(false);
      setLoadError(null);
      return;
    }

    if (!isFirebaseConfigured || !user || user.isDevPreview) {
      setLoadingRecord(false);
      setLoadError('Connect Firebase with an authorized session to edit an existing DFM record.');
      return;
    }

    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);

    getDfmRecordWithTransactions(id)
      .then((rec) => {
        if (cancelled) return;
        if (!rec) {
          setLoadError('The requested DFM record was not found.');
          setLoadingRecord(false);
          return;
        }
        if (!canEditRecord(rec, user)) {
          setLoadError(
            'This record cannot be edited with your current role or status. Completed and Pending Review records are locked.'
          );
          setLoadingRecord(false);
          return;
        }

        setReferenceNumber(rec.referenceNumber || null);
        setRecordStatus(rec.status || DFM_STATUS.DRAFT);
        setCorrectionRemarks(rec.correctionRemarks || '');
        setFormData({
          clientName: rec.clientName || '',
          brPvNumber: rec.brPvNumber || '',
          tinNumber: rec.tinNumber || '',
          monitoringStartDate: rec.monitoringStartDate || '',
          monitoringEndDate: rec.monitoringEndDate || '',
          transactions: hydrateTransactionsForForm(rec.transactions || []),
          documents: rec.documents || createEmptyDocumentsMap(),
        });
        setMaxVisitedStep(4);
        setLoadingRecord(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(formatDfmError(err));
          setLoadingRecord(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, user]);

  const isBusy = saving || submitting;

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (step1Errors[field]) {
      setStep1Errors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleAddRow = () => {
    const defaultDate = formData.monitoringStartDate || '';
    setFormData((prev) => ({
      ...prev,
      transactions: [...prev.transactions, createEmptyTransactionRow(defaultDate)],
    }));
    setStep2FormError(null);
  };

  const handleUpdateRow = (rowId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row
      ),
    }));
    if (step2RowErrors[rowId]?.[field]) {
      setStep2RowErrors((prev) => {
        const nextRowErr = { ...prev[rowId] };
        delete nextRowErr[field];
        const next = { ...prev };
        if (Object.keys(nextRowErr).length === 0) {
          delete next[rowId];
        } else {
          next[rowId] = nextRowErr;
        }
        return next;
      });
    }
    if (step2FormError) setStep2FormError(null);
  };

  const handleRemoveRow = (rowId) => {
    setFormData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((row) => row.id !== rowId),
    }));
    setStep2RowErrors((prev) => {
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
  };

  const handleNext = () => {
    if (currentStep === 1) {
      const errs = validateStep1(formData);
      setStep1Errors(errs);
      if (Object.keys(errs).length > 0) {
        showWarning('Please complete all required Client & Monitoring Period fields.', 'Check Step 1');
        return;
      }
    } else if (currentStep === 2) {
      const res = validateStep2(
        formData.transactions,
        formData.monitoringStartDate,
        formData.monitoringEndDate,
        { requireAtLeastOne: true }
      );
      setStep2FormError(res.formError);
      setStep2RowErrors(res.rowErrors);
      if (res.hasErrors) {
        showWarning(res.formError || 'Fix transaction ledger errors first.', 'Check Step 2');
        return;
      }
    }

    const nextStep = Math.min(4, currentStep + 1);
    setCurrentStep(nextStep);
    setMaxVisitedStep((prev) => Math.max(prev, nextStep));
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const persistDraftInternal = async ({ silent = false } = {}) => {
    const draftCheck = validateForDraftSave(formData);
    setStep1Errors(draftCheck.step1Errors);
    setStep2RowErrors(draftCheck.rowErrors);
    if (!draftCheck.valid) {
      showError('Fix invalid date or amount values before saving Draft.', 'Validation Error');
      return null;
    }

    if (!recordId) {
      const created = await createDfmDraft(formData, user);
      setRecordId(created.id);
      setReferenceNumber(created.referenceNumber);
      setRecordStatus(DFM_STATUS.DRAFT);
      if (!silent) {
        showSuccess(`Draft ${created.referenceNumber} saved to database.`, 'Draft Saved');
      }
      navigate(`${DFM_BASE_PATH}/edit/${created.id}`, { replace: true });
      return created.id;
    }

    await updateDfmRecord(recordId, formData, user);
    if (!silent) {
      showSuccess(
        `${referenceNumber || 'DFM record'} updated successfully.`,
        'Changes Saved'
      );
    }
    return recordId;
  };

  const handleSaveDraft = async () => {
    if (busyLockRef.current) return;
    busyLockRef.current = true;
    setSaving(true);
    try {
      await persistDraftInternal();
    } catch (err) {
      showError(formatDfmError(err), 'Save Failed');
    } finally {
      setSaving(false);
      busyLockRef.current = false;
    }
  };

  const handleSubmit = async () => {
    if (busyLockRef.current) return;

    const allowDocPending = isDevDocPendingSubmitAllowed();
    const validation = validateForSubmit(formData, { allowDocumentPending: allowDocPending });
    setStep1Errors(validation.step1Errors);
    setStep2FormError(validation.step2Result.formError);
    setStep2RowErrors(validation.step2Result.rowErrors);
    setDocErrors(validation.docErrors);

    if (!validation.valid) {
      if (Object.keys(validation.step1Errors).length > 0) {
        setCurrentStep(1);
      } else if (validation.step2Result.hasErrors) {
        setCurrentStep(2);
      } else {
        setCurrentStep(4);
      }
      const message =
        validation.docErrors[0] ||
        validation.step2Result.formError ||
        Object.values(validation.step1Errors)[0] ||
        'Complete all required sections before submitting.';
      showWarning(message, 'Submission Incomplete');
      return;
    }

    busyLockRef.current = true;
    setSubmitting(true);
    try {
      let targetId = recordId;
      if (!targetId) {
        const created = await createDfmDraft(formData, user);
        targetId = created.id;
        setRecordId(created.id);
        setReferenceNumber(created.referenceNumber);
      }

      await submitDfmRecord(targetId, formData, user);
      showSuccess(
        recordStatus === DFM_STATUS.CORRECTION_REQUIRED
          ? 'Corrected DFM record resubmitted for Admin review.'
          : 'DFM record submitted for Admin review.',
        'Submitted Successfully'
      );
      navigate(`${DFM_BASE_PATH}/view/${targetId}`, { replace: true });
    } catch (err) {
      showError(formatDfmError(err), 'Submission Failed');
    } finally {
      setSubmitting(false);
      busyLockRef.current = false;
    }
  };

  return (
    <AppLayout
      title={
        isEditMode
          ? `Edit DFM Record${referenceNumber ? ` · ${referenceNumber}` : ''}`
          : 'New DFM Record'
      }
      subtitle="Daily Finance & Monitoring four-step record wizard"
      kpis={kpis}
    >
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <Link
          to={DFM_BASE_PATH}
          className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={14} />
          <span>Back to Dashboard</span>
        </Link>

        <div className="d-flex align-items-center gap-2">
          {referenceNumber && <span className="scbc-ref-code">{referenceNumber}</span>}
          <StatusBadge status={recordStatus} />
        </div>
      </div>

      <ConnectionBanner />

      {recordStatus === DFM_STATUS.CORRECTION_REQUIRED && correctionRemarks && (
        <div className="scbc-alert-danger p-3 mb-4 small d-flex align-items-start gap-2" role="alert">
          <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
          <div>
            <div className="fw-semibold mb-1">Correction Remarks from Admin Reviewer</div>
            <div>{correctionRemarks}</div>
          </div>
        </div>
      )}

      {loadingRecord ? (
        <LoadingState message="Loading DFM record..." />
      ) : loadError ? (
        <div className="scbc-panel p-4">
          <div className="scbc-alert-danger p-3 small mb-3">{loadError}</div>
          <Link to={DFM_BASE_PATH} className="btn btn-sm btn-scbc-gold">
            Return to Dashboard
          </Link>
        </div>
      ) : (
        <>
          <StepIndicator
            currentStep={currentStep}
            maxVisitedStep={maxVisitedStep}
            onStepClick={(stepId) => setCurrentStep(stepId)}
          />

          <div className="mb-4">
            {currentStep === 1 && (
              <Step1ClientPeriod
                data={formData}
                errors={step1Errors}
                onChange={handleFieldChange}
                disabled={isBusy}
              />
            )}

            {currentStep === 2 && (
              <Step2TransactionLedger
                transactions={formData.transactions}
                monitoringStartDate={formData.monitoringStartDate}
                monitoringEndDate={formData.monitoringEndDate}
                formError={step2FormError}
                rowErrors={step2RowErrors}
                onAddRow={handleAddRow}
                onUpdateRow={handleUpdateRow}
                onRemoveRow={handleRemoveRow}
                disabled={isBusy}
              />
            )}

            {currentStep === 3 && (
              <Step3FinancialSummary transactions={formData.transactions} />
            )}

            {currentStep === 4 && (
              <Step4DocumentsReview
                recordId={recordId}
                formData={formData}
                user={user}
                onDocumentsChange={(nextDocs) =>
                  setFormData((prev) => ({ ...prev, documents: nextDocs }))
                }
                onEnsureRecordSaved={() => persistDraftInternal({ silent: true })}
                disabled={isBusy}
                docErrors={docErrors}
              />
            )}
          </div>

          {/* Sticky Bottom Navigation Bar */}
          <div className="scbc-panel">
            <div className="scbc-panel-body d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-scbc-outline d-inline-flex align-items-center gap-1"
                  onClick={handlePrevious}
                  disabled={currentStep === 1 || isBusy}
                >
                  <ArrowLeft size={15} />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  className="btn btn-scbc-outline d-inline-flex align-items-center gap-1"
                  onClick={handleSaveDraft}
                  disabled={isBusy}
                >
                  <Save size={15} />
                  <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                </button>
              </div>

              <div className="d-flex gap-2">
                {currentStep < 4 ? (
                  <button
                    type="button"
                    className="btn btn-scbc-gold d-inline-flex align-items-center gap-1"
                    onClick={handleNext}
                    disabled={isBusy}
                  >
                    <span>Next</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-scbc-gold d-inline-flex align-items-center gap-1"
                    onClick={handleSubmit}
                    disabled={isBusy}
                  >
                    <Send size={15} />
                    <span>
                      {submitting
                        ? 'Submitting...'
                        : recordStatus === DFM_STATUS.CORRECTION_REQUIRED
                        ? 'Resubmit for Review'
                        : 'Submit for Review'}
                    </span>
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
