import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { CompanyDetails } from './components/CompanyDetails/CompanyDetails';
import { CompanySummaryBar } from './components/CompanySummaryBar/CompanySummaryBar';
import { Declaration } from './components/Declaration/Declaration';
import { DirectorDetails } from './components/DirectorDetails/DirectorDetails';
import { DocumentUpload } from './components/DocumentUpload/DocumentUpload';
import { FinancialYear } from './components/FinancialYear/FinancialYear';
import { FormButtons } from './components/FormButtons/FormButtons';
import { Header } from './components/Header/Header';
import { HorizontalStepper } from './components/HorizontalStepper/HorizontalStepper';
import { NoOperation } from './components/NoOperation/NoOperation';
import { ReviewSubmit } from './components/ReviewSubmit/ReviewSubmit';
import { SecretaryDetails } from './components/SecretaryDetails/SecretaryDetails';
import { SubmissionConfirmation } from './components/SubmissionConfirmation/SubmissionConfirmation';
import { ToastNotification } from './components/ToastNotification/ToastNotification';
import {
  CTFN_STEPS,
  createEmptyDirector,
  createInitialFormState,
} from './config/formSchema';
import { getFirebaseServices } from './firebase/firebaseConfig';
import {
  clearActiveSubmissionPointer,
  generateReferenceNumber,
  generateSubmissionId,
  readActiveSubmissionPointer,
  retrieveFormRecord,
  saveActiveSubmissionPointer,
  saveDraft,
  submitFinalApplication,
} from './services/firestoreService';
import { deleteDocumentFile, uploadDocumentFile, validateUploadFile } from './services/storageService';
import { validateAllSections, validateStep } from './utils/validation';

function computeCompletedMap(formData) {
  const completed = {};
  CTFN_STEPS.forEach((step) => {
    if (step.id === 'review') return;
    const stepErrors = validateStep(step.id, formData);
    completed[step.id] = Object.keys(stepErrors).length === 0;
  });
  return completed;
}

function hasEnteredAnyData(formData) {
  const c = formData.companyDetails || {};
  const fy = formData.financialYearDetails || {};
  const noOp = formData.noOperationDetails || {};
  const sec = formData.secretaryDetails || {};
  const dec = formData.declaration || {};
  const hasCompany = Object.values(c).some((v) => String(v || '').trim() !== '');
  const hasFy = Object.values(fy).some((v) => String(v || '').trim() !== '');
  const hasNoOp = Object.values(noOp).some((v) => String(v || '').trim() !== '');
  const hasDir = (formData.directors || []).some((d) =>
    [d.fullName, d.identificationNumber, d.residentialAddress, d.email, d.contactNumber].some(
      (v) => String(v || '').trim() !== ''
    )
  );
  const hasSec = Object.values(sec).some((v) => String(v || '').trim() !== '');
  const hasDocs = (formData.documents || []).length > 0;
  const hasDec =
    String(dec.authorizedPersonName || '').trim() !== '' ||
    String(dec.designation || '').trim() !== '' ||
    Boolean(dec.confirmed);

  return hasCompany || hasFy || hasNoOp || hasDir || hasSec || hasDocs || hasDec;
}

function syncDraftUrlQuery(submissionId) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const url = new URL(window.location.href);
  if (submissionId) {
    url.searchParams.set('draft', submissionId);
  } else {
    url.searchParams.delete('draft');
  }
  window.history.replaceState({}, '', url.toString());
}

export function App() {
  const firebaseStatus = getFirebaseServices();
  const firebaseConfigured = firebaseStatus.configured;

  const [initialRestoreId] = useState(() => {
    if (!firebaseConfigured) return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('draft') || readActiveSubmissionPointer();
  });

  const [submissionId, setSubmissionId] = useState(() => initialRestoreId || generateSubmissionId());

  const [referenceNumber, setReferenceNumber] = useState(() => generateReferenceNumber());
  const [formData, setFormData] = useState(() => createInitialFormState());

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepErrors, setStepErrors] = useState({});
  const [errorSteps, setErrorSteps] = useState({});
  const [pendingFiles, setPendingFiles] = useState([]);
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [existsInFirestore, setExistsInFirestore] = useState(false);
  const [isLoadingDraft, setIsLoadingDraft] = useState(() => Boolean(initialRestoreId));
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [firebaseErrorBanner, setFirebaseErrorBanner] = useState(() => {
    if (!firebaseStatus.configured) {
      return `Firebase configuration incomplete. Missing environment variables: ${firebaseStatus.missingKeys.join(', ')}.`;
    }
    if (firebaseStatus.initializationError) {
      return `Firebase initialization failed: ${firebaseStatus.initializationError.message}`;
    }
    return '';
  });
  const [submissionResult, setSubmissionResult] = useState(null);
  const [toasts, setToasts] = useState([]);

  const saveInFlightRef = useRef(false);
  const autoSaveTimerRef = useRef(null);
  const formDataRef = useRef(formData);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  const addToast = useCallback((type, title, message) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Retrieve saved draft from Cloud Firestore on initial load / browser refresh
  useEffect(() => {
    if (!firebaseConfigured || !initialRestoreId) return;

    const params = new URLSearchParams(window.location.search);
    let cancelled = false;

    retrieveFormRecord(initialRestoreId)
      .then((record) => {
        if (cancelled) return;

        if (!record) {
          if (params.get('draft')) {
            addToast(
              'info',
              'Draft Not Found',
              'No saved Cloud Firestore draft matched that ID. Starting a new filing.'
            );
            syncDraftUrlQuery(null);
          }
          clearActiveSubmissionPointer();
          return;
        }

        if (record.status === 'Submitted' || record.status === 'submitted') {
          clearActiveSubmissionPointer();
          syncDraftUrlQuery(null);
          const freshId = generateSubmissionId();
          setSubmissionId(freshId);
          setReferenceNumber(generateReferenceNumber());
          setExistsInFirestore(false);
          return;
        }

        const defaults = createInitialFormState();
        setSubmissionId(record.submissionId);
        setReferenceNumber(record.referenceNumber || generateReferenceNumber());
        setExistsInFirestore(true);
        setFormData({
          ...defaults,
          companyDetails: { ...defaults.companyDetails, ...(record.companyDetails || {}) },
          financialYearDetails: {
            ...defaults.financialYearDetails,
            ...(record.financialYearDetails || {}),
          },
          noOperationDetails: {
            ...defaults.noOperationDetails,
            ...(record.noOperationDetails || {}),
          },
          directors:
            record.directors?.length > 0
              ? record.directors
              : [createEmptyDirector('dir_restored_1')],
          secretaryDetails: { ...defaults.secretaryDetails, ...(record.secretaryDetails || {}) },
          documents: record.documents || [],
          declaration: { ...defaults.declaration, ...(record.declaration || {}) },
        });
        setHasUnsavedChanges(false);
        setLastSavedAt(
          record.updatedAt?.toDate ? record.updatedAt.toDate().toISOString() : new Date().toISOString()
        );
        saveActiveSubmissionPointer(record.submissionId);
        syncDraftUrlQuery(record.submissionId);
        setFirebaseErrorBanner('');
        addToast(
          'info',
          'Saved Draft Restored',
          `Loaded filing ${record.referenceNumber} from Cloud Firestore.`
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setFirebaseErrorBanner(err.message);
        addToast('error', 'Firestore Retrieval Error', err.message);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingDraft(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [addToast, firebaseConfigured, initialRestoreId]);

  const persistDraftToFirestore = useCallback(
    async ({ dataOverride = null, showSuccessToast = false } = {}) => {
      if (submissionResult || saveInFlightRef.current) return false;
      const targetData = dataOverride || formData;
      if (!dataOverride && !hasEnteredAnyData(targetData)) return false;

      saveInFlightRef.current = true;
      setIsSaving(true);

      try {
        await saveDraft({
          submissionId,
          referenceNumber,
          formData: targetData,
          existsInFirestore,
        });

        setExistsInFirestore(true);
        setHasUnsavedChanges(false);
        setLastSavedAt(new Date().toISOString());
        setFirebaseErrorBanner('');
        saveActiveSubmissionPointer(submissionId);
        syncDraftUrlQuery(submissionId);

        if (showSuccessToast) {
          addToast(
            'success',
            'Saved to Cloud Firestore',
            `Draft ${referenceNumber} (ID: ${submissionId}) saved successfully.`
          );
        }
        return true;
      } catch (err) {
        setFirebaseErrorBanner(err.message);
        addToast('error', 'Firestore Save Failed', err.message);
        return false;
      } finally {
        saveInFlightRef.current = false;
        setIsSaving(false);
      }
    },
    [
      addToast,
      existsInFirestore,
      formData,
      referenceNumber,
      submissionId,
      submissionResult,
    ]
  );

  // Debounced auto-save to Cloud Firestore after edits (avoids duplicate records by reusing submissionId)
  useEffect(() => {
    if (!firebaseConfigured || submissionResult || isLoadingDraft || !hasUnsavedChanges) {
      return undefined;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      persistDraftToFirestore({ showSuccessToast: false });
    }, 1800);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [
    firebaseConfigured,
    formData,
    hasUnsavedChanges,
    isLoadingDraft,
    persistDraftToFirestore,
    submissionResult,
  ]);

  const completedSteps = useMemo(() => computeCompletedMap(formData), [formData]);
  const validationSummary = useMemo(
    () => validateAllSections(CTFN_STEPS, formData),
    [formData]
  );

  const currentStep = CTFN_STEPS[currentStepIndex];

  const updateSectionField = (sectionKey, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [field]: value,
      },
    }));
    setHasUnsavedChanges(true);

    setStepErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleUpdateDirector = (directorId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      directors: prev.directors.map((dir) =>
        dir.id === directorId ? { ...dir, [field]: value } : dir
      ),
    }));
    setHasUnsavedChanges(true);

    const directorIdx = formData.directors.findIndex((d) => d.id === directorId);
    const errKey = `${directorIdx}.${field}`;
    setStepErrors((prev) => {
      if (!prev[errKey]) return prev;
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const handleAddDirector = () => {
    setFormData((prev) => ({
      ...prev,
      directors: [...prev.directors, createEmptyDirector()],
    }));
    setHasUnsavedChanges(true);
  };

  const handleRemoveDirector = (directorId) => {
    setFormData((prev) => {
      if (prev.directors.length <= 1) return prev;
      return {
        ...prev,
        directors: prev.directors.filter((dir) => dir.id !== directorId),
      };
    });
    setHasUnsavedChanges(true);
    setStepErrors({});
  };

  const anyUploadsInProgress = useMemo(
    () => pendingFiles.some((item) => item.status === 'uploading'),
    [pendingFiles]
  );

  const handleSelectFiles = (files, defaultCategory = 'Supporting_Documents') => {
    const validEntries = [];
    for (const file of files) {
      const check = validateUploadFile(file);
      if (!check.valid) {
        addToast('error', 'File Validation Error', check.error);
      } else {
        validEntries.push({
          tempId: `sel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          file,
          category: defaultCategory,
          status: 'ready',
          progress: 0,
          error: '',
        });
      }
    }

    if (validEntries.length > 0) {
      setPendingFiles((prev) => [...prev, ...validEntries]);
      setStepErrors((prev) => {
        if (!prev.documents) return prev;
        const next = { ...prev };
        delete next.documents;
        return next;
      });
      addToast(
        'info',
        'File Selected',
        `${validEntries.length} file${validEntries.length === 1 ? '' : 's'} validated and ready to upload.`
      );
    }
  };

  const handleChangePendingCategory = (tempId, category) => {
    setPendingFiles((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, category } : item))
    );
  };

  const handleDiscardPending = (tempId) => {
    setPendingFiles((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const uploadPendingEntry = async (entry) => {
    setPendingFiles((prev) =>
      prev.map((item) =>
        item.tempId === entry.tempId
          ? { ...item, status: 'uploading', progress: 0, error: '' }
          : item
      )
    );

    try {
      const uploaded = await uploadDocumentFile({
        submissionId,
        referenceNumber,
        file: entry.file,
        category: entry.category,
        onProgress: (progress) => {
          setPendingFiles((prev) =>
            prev.map((item) => (item.tempId === entry.tempId ? { ...item, progress } : item))
          );
        },
      });

      // Only save metadata in Cloud Firestore AFTER file upload succeeds in Firebase Storage
      const latestForm = formDataRef.current;
      const nextFormSnapshot = {
        ...latestForm,
        documents: [...latestForm.documents, uploaded],
      };
      formDataRef.current = nextFormSnapshot;
      setFormData(nextFormSnapshot);

      setPendingFiles((prev) => prev.filter((item) => item.tempId !== entry.tempId));
      setStepErrors((prev) => {
        if (!prev.documents) return prev;
        const next = { ...prev };
        delete next.documents;
        return next;
      });

      setFirebaseErrorBanner('');
      addToast(
        'success',
        'File Uploaded to Cloudinary',
        `${uploaded.documentName} uploaded and synced to Cloud Firestore.`
      );

      await persistDraftToFirestore({
        dataOverride: nextFormSnapshot,
        showSuccessToast: false,
      });
    } catch (err) {
      setPendingFiles((prev) =>
        prev.map((item) =>
          item.tempId === entry.tempId
            ? { ...item, status: 'failed', progress: 0, error: err.message }
            : item
        )
      );
      setFirebaseErrorBanner(err.message);
      addToast('error', 'Upload Failed', err.message);
    }
  };

  const handleUploadSingle = (tempId) => {
    const entry = pendingFiles.find((item) => item.tempId === tempId);
    if (!entry || entry.status === 'uploading') return;
    uploadPendingEntry(entry);
  };

  const handleUploadAll = async () => {
    const targets = pendingFiles.filter(
      (item) => item.status === 'ready' || item.status === 'failed'
    );
    for (const entry of targets) {
      await uploadPendingEntry(entry);
    }
  };

  const handleRetryUpload = (tempId) => {
    const entry = pendingFiles.find((item) => item.tempId === tempId);
    if (!entry || entry.status === 'uploading') return;
    uploadPendingEntry(entry);
  };

  const handleRemoveDocument = async (docItem) => {
    const docName = docItem.documentName || docItem.originalFileName || docItem.name || 'Document';
    setDeletingDocId(docItem.id);
    try {
      await deleteDocumentFile(docItem);

      const latestForm = formDataRef.current;
      const nextFormSnapshot = {
        ...latestForm,
        documents: latestForm.documents.filter((d) => d.id !== docItem.id),
      };
      formDataRef.current = nextFormSnapshot;
      setFormData(nextFormSnapshot);

      addToast('info', 'File Removed', `${docName} removed from this CTFN application.`);

      if (existsInFirestore) {
        await persistDraftToFirestore({
          dataOverride: nextFormSnapshot,
          showSuccessToast: false,
        });
      }
    } catch (err) {
      setFirebaseErrorBanner(err.message);
      addToast('error', 'Remove Failed', err.message);
    } finally {
      setDeletingDocId(null);
    }
  };

  const flushAutoSaveOnNavigate = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (hasUnsavedChanges && firebaseConfigured && hasEnteredAnyData(formData)) {
      persistDraftToFirestore({ showSuccessToast: false });
    }
  };

  const handleSelectStep = (targetIndex) => {
    if (targetIndex === currentStepIndex) return;

    if (currentStep.id !== 'review') {
      const currentErrors = validateStep(currentStep.id, formData);
      setErrorSteps((prev) => ({
        ...prev,
        [currentStep.id]: Object.keys(currentErrors).length > 0,
      }));
    }

    flushAutoSaveOnNavigate();
    setStepErrors({});
    setCurrentStepIndex(targetIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevious = () => {
    if (currentStepIndex === 0) return;
    flushAutoSaveOnNavigate();
    setStepErrors({});
    setCurrentStepIndex((prev) => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    const errors = validateStep(currentStep.id, formData);
    if (Object.keys(errors).length > 0) {
      setStepErrors(errors);
      setErrorSteps((prev) => ({ ...prev, [currentStep.id]: true }));
      addToast(
        'error',
        'Validation Required',
        `Please complete all required fields in ${currentStep.number}. ${currentStep.title}.`
      );
      return;
    }

    flushAutoSaveOnNavigate();
    setStepErrors({});
    setErrorSteps((prev) => ({ ...prev, [currentStep.id]: false }));
    setCurrentStepIndex((prev) => Math.min(CTFN_STEPS.length - 1, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProgress = async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await persistDraftToFirestore({ dataOverride: formData, showSuccessToast: true });
  };

  const handleFinalSubmit = async () => {
    if (anyUploadsInProgress) {
      addToast('error', 'Uploads In Progress', 'Please wait for all document uploads to complete.');
      return;
    }

    const summary = validateAllSections(CTFN_STEPS, formData);
    if (!summary.isValid) {
      const newErrorFlags = {};
      Object.keys(summary.errorsByStep).forEach((k) => {
        newErrorFlags[k] = true;
      });
      setErrorSteps(newErrorFlags);

      const firstStep = CTFN_STEPS[summary.firstInvalidStepIndex];
      setCurrentStepIndex(summary.firstInvalidStepIndex);
      setStepErrors(summary.errorsByStep[firstStep.id] || {});
      addToast(
        'error',
        'Submission Blocked — Incomplete Form',
        `Please complete ${firstStep.number}. ${firstStep.title} before submitting.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    setIsSubmitting(true);
    try {
      const result = await submitFinalApplication({
        submissionId,
        referenceNumber,
        formData,
      });

      setHasUnsavedChanges(false);
      setFirebaseErrorBanner('');
      syncDraftUrlQuery(null);
      setSubmissionResult(result);
      addToast(
        'success',
        'CTFN Filing Submitted',
        `Application stored in Cloud Firestore with reference ${result.referenceNumber}.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFirebaseErrorBanner(err.message);
      addToast('error', 'Submission Error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNewFiling = () => {
    clearActiveSubmissionPointer();
    syncDraftUrlQuery(null);
    setSubmissionResult(null);
    setFormData(createInitialFormState());
    setSubmissionId(generateSubmissionId());
    setReferenceNumber(generateReferenceNumber());
    setExistsInFirestore(false);
    setHasUnsavedChanges(false);
    setStepErrors({});
    setErrorSteps({});
    setPendingFiles([]);
    setDeletingDocId(null);
    setLastSavedAt(null);
    setCurrentStepIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderCurrentSection = () => {
    switch (currentStep.id) {
      case 'company':
        return (
          <CompanyDetails
            data={formData.companyDetails}
            errors={stepErrors}
            onChange={(field, val) => updateSectionField('companyDetails', field, val)}
          />
        );
      case 'financialYear':
        return (
          <FinancialYear
            data={formData.financialYearDetails}
            errors={stepErrors}
            onChange={(field, val) => updateSectionField('financialYearDetails', field, val)}
          />
        );
      case 'noOperation':
        return (
          <NoOperation
            data={formData.noOperationDetails}
            errors={stepErrors}
            onChange={(field, val) => updateSectionField('noOperationDetails', field, val)}
          />
        );
      case 'directors':
        return (
          <DirectorDetails
            directors={formData.directors}
            errors={stepErrors}
            onUpdateDirector={handleUpdateDirector}
            onAddDirector={handleAddDirector}
            onRemoveDirector={handleRemoveDirector}
          />
        );
      case 'secretary':
        return (
          <SecretaryDetails
            data={formData.secretaryDetails}
            errors={stepErrors}
            onChange={(field, val) => updateSectionField('secretaryDetails', field, val)}
          />
        );
      case 'documents':
        return (
          <DocumentUpload
            documents={formData.documents}
            pendingFiles={pendingFiles}
            deletingDocId={deletingDocId}
            error={stepErrors.documents}
            onSelectFiles={handleSelectFiles}
            onChangePendingCategory={handleChangePendingCategory}
            onUploadSingle={handleUploadSingle}
            onUploadAll={handleUploadAll}
            onRetryUpload={handleRetryUpload}
            onDiscardPending={handleDiscardPending}
            onRemoveDocument={handleRemoveDocument}
          />
        );
      case 'declaration':
        return (
          <Declaration
            data={formData.declaration}
            errors={stepErrors}
            onChange={(field, val) => updateSectionField('declaration', field, val)}
          />
        );
      case 'review':
        return (
          <ReviewSubmit
            formData={formData}
            validationSummary={validationSummary}
            onJumpToStep={handleSelectStep}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="ctfn-app-shell">
      <div className="app-blueprint-backdrop" aria-hidden="true" />

      <ToastNotification toasts={toasts} onDismiss={dismissToast} />

      <Header
        referenceNumber={submissionResult?.referenceNumber || referenceNumber}
        isSubmitted={Boolean(submissionResult)}
        firebaseConfigured={firebaseConfigured}
      />

      <main className="ctfn-main">
        <div className="ctfn-container">
          <div className="ctfn-workspace-stack">
            <CompanySummaryBar
              formData={formData}
              isSubmitted={Boolean(submissionResult)}
            />

            {firebaseErrorBanner && (
              <div
                className="ctfn-schema-note"
                role="alert"
                style={{
                  marginBottom: 0,
                  background: 'rgba(244, 63, 94, 0.12)',
                  borderColor: 'rgba(244, 63, 94, 0.45)',
                  color: '#fecdd3',
                }}
              >
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{firebaseErrorBanner}</span>
              </div>
            )}

            {isLoadingDraft ? (
              <section className="ctfn-form-card" aria-label="Loading saved draft">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 12,
                    padding: '44px 16px',
                    color: '#cbd5e1',
                  }}
                >
                  <Loader2 size={22} className="ctfn-spin" color="#22d3ee" />
                  <span>Retrieving saved CTFN filing from Cloud Firestore...</span>
                </div>
              </section>
            ) : submissionResult ? (
              <SubmissionConfirmation
                submissionResult={submissionResult}
                formData={formData}
                onStartNewFiling={handleStartNewFiling}
              />
            ) : (
              <>
                <HorizontalStepper
                  steps={CTFN_STEPS}
                  currentStepIndex={currentStepIndex}
                  completedSteps={completedSteps}
                  errorSteps={errorSteps}
                  onSelectStep={handleSelectStep}
                  lastSavedAt={lastSavedAt}
                  isSaving={isSaving}
                  hasUnsavedChanges={hasUnsavedChanges}
                />

                <section className="ctfn-form-card" aria-label={currentStep.title}>
                  {renderCurrentSection()}
                </section>

                <FormButtons
                  isFirstStep={currentStepIndex === 0}
                  isLastStep={currentStepIndex === CTFN_STEPS.length - 1}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                  onSaveProgress={handleSaveProgress}
                  onFinalSubmit={handleFinalSubmit}
                  isSaving={isSaving}
                  isSubmitting={isSubmitting}
                  isUploadingDocs={anyUploadsInProgress}
                />
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
