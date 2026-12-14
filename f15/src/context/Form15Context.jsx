import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  COLLECTIONS,
  createRecord,
  upsertRecord,
  updateRecord,
  deleteRecord,
  listAllApplications,
  loadFullApplicationBundle,
  deleteApplicationCascade,
} from '../firebase/firestoreService';
import { uploadAttachmentFile, deleteAttachmentFile } from '../firebase/storageService';
import { isFirebaseConfigured } from '../firebase/config';
import { FORM15_MODULES } from '../constants/formModules';
import { generateReferenceCode } from '../utils/formatters';
import { evaluateBundleReadiness } from '../utils/validation';

const Form15Context = createContext(null);

const EMPTY_BUNDLE = {
  application: null,
  company: null,
  shareCapital: [],
  shareholders: [],
  directors: [],
  secretary: null,
  auditor: null,
  accountingRecord: null,
  agmDetail: null,
  beneficialOwners: [],
  attachments: [],
  declaration: null,
  payments: [],
  submissionRecord: null,
};

export function Form15Provider({ children }) {
  const [activeView, setActiveView] = useState('form');
  const [activeStep, setActiveStep] = useState(0);
  const [applicationsList, setApplicationsList] = useState([]);
  const [applicationId, setApplicationId] = useState(null);
  const [bundle, setBundle] = useState(EMPTY_BUNDLE);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [flashes, setFlashes] = useState([]);
  const [savedFilingsOpen, setSavedFilingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dismissFlash = useCallback((id) => {
    setFlashes((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const addFlash = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFlashes((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setFlashes((prev) => prev.filter((f) => f.id !== id));
    }, 5200);
  }, []);

  const refreshApplicationsList = useCallback(async () => {
    if (!isFirebaseConfigured) return [];
    const list = await listAllApplications();
    setApplicationsList(list);
    return list;
  }, []);

  const loadApplication = useCallback(
    async (id, targetStep = 0) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const loaded = await loadFullApplicationBundle(id);
        setApplicationId(id);
        setBundle(loaded);
        if (typeof targetStep === 'number') {
          setActiveStep(targetStep);
        }
        setActiveView('form');
      } catch (err) {
        const msg = err?.message || 'Failed to load Form 15 application.';
        setError(msg);
        addFlash(msg, 'error');
      } finally {
        setLoading(false);
      }
    },
    [addFlash]
  );

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      if (!isFirebaseConfigured) return;
      setLoading(true);
      try {
        const list = await listAllApplications();
        if (!mounted) return;
        setApplicationsList(list);
        if (list.length > 0) {
          const loaded = await loadFullApplicationBundle(list[0].id);
          if (!mounted) return;
          setApplicationId(list[0].id);
          setBundle(loaded);
          // Always start on Company Details per UI specification
          setActiveStep(0);
        }
      } catch (err) {
        if (!mounted) return;
        const msg = err?.message || 'Unable to connect to Firestore.';
        setError(msg);
        addFlash(msg, 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, [addFlash]);

  const startNewApplication = useCallback(() => {
    setApplicationId(null);
    setBundle(EMPTY_BUNDLE);
    setActiveStep(0);
    setActiveView('form');
    setError(null);
    setSavedFilingsOpen(false);
    addFlash('Started a new Form 15 Annual Return draft.', 'info');
  }, [addFlash]);

  const ensureApplicationId = useCallback(
    async (initialMeta = {}) => {
      if (applicationId) return applicationId;
      const referenceNumber = generateReferenceCode('F15');
      const created = await createRecord(COLLECTIONS.APPLICATIONS, {
        referenceNumber,
        status: 'Draft',
        paymentStatus: 'Unpaid',
        currentStep: activeStep,
        companyName: initialMeta.companyName || '',
        registrationNumber: initialMeta.registrationNumber || '',
        beneficialOwnershipNotApplicable: false,
        completedSteps: {},
      });
      setApplicationId(created.id);
      setBundle((prev) => ({ ...prev, application: created }));
      await refreshApplicationsList();
      return created.id;
    },
    [applicationId, activeStep, refreshApplicationsList]
  );

  const syncApplicationMeta = useCallback(
    async (appId, patch = {}) => {
      const mergedCompleted = {
        ...(bundle.application?.completedSteps || {}),
        ...(patch.completedSteps || {}),
      };
      const payload = {
        ...patch,
        completedSteps: mergedCompleted,
      };
      await updateRecord(COLLECTIONS.APPLICATIONS, appId, payload);
      setBundle((prev) => ({
        ...prev,
        application: {
          ...(prev.application || { id: appId }),
          ...payload,
        },
      }));
      await refreshApplicationsList();
    },
    [bundle.application, refreshApplicationsList]
  );

  const runMutation = useCallback(
    async (fn, successMsg) => {
      setSaving(true);
      setError(null);
      try {
        const result = await fn();
        if (successMsg) addFlash(successMsg, 'success');
        return result;
      } catch (err) {
        const msg = err?.message || 'Operation failed.';
        setError(msg);
        addFlash(msg, 'error');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [addFlash]
  );

  // Module 1: Company Details
  const saveCompanyDetails = useCallback(
    async (data, { goNext = false } = {}) =>
      runMutation(async () => {
        const appId = await ensureApplicationId({
          companyName: data.companyName,
          registrationNumber: data.registrationNumber,
        });
        const saved = await upsertRecord(COLLECTIONS.COMPANIES, appId, {
          ...data,
          applicationId: appId,
        });
        setBundle((prev) => ({ ...prev, company: saved }));
        await syncApplicationMeta(appId, {
          companyName: data.companyName,
          registrationNumber: data.registrationNumber,
          currentStep: goNext ? 1 : 0,
          completedSteps: { 'company-details': true },
        });
        if (goNext) setActiveStep(1);
        return saved;
      }, 'Company details saved to Firestore.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  // Module 2: Share Capital CRUD
  const addShareCapital = useCallback(
    async (item) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await createRecord(COLLECTIONS.SHARE_CAPITAL, {
          ...item,
          applicationId: appId,
        });
        setBundle((prev) => ({
          ...prev,
          shareCapital: [...prev.shareCapital, saved],
        }));
        await syncApplicationMeta(appId, { completedSteps: { 'share-capital': true } });
        return saved;
      }, 'Share capital class added.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  const editShareCapital = useCallback(
    async (id, item) =>
      runMutation(async () => {
        const saved = await updateRecord(COLLECTIONS.SHARE_CAPITAL, id, item);
        setBundle((prev) => ({
          ...prev,
          shareCapital: prev.shareCapital.map((s) => (s.id === id ? { ...s, ...saved } : s)),
        }));
        return saved;
      }, 'Share capital class updated.'),
    [runMutation]
  );

  const removeShareCapital = useCallback(
    async (id) =>
      runMutation(async () => {
        await deleteRecord(COLLECTIONS.SHARE_CAPITAL, id);
        const remaining = bundle.shareCapital.filter((s) => s.id !== id);
        setBundle((prev) => ({ ...prev, shareCapital: remaining }));
        if (applicationId) {
          await syncApplicationMeta(applicationId, {
            completedSteps: { 'share-capital': remaining.length > 0 },
          });
        }
      }, 'Share capital class removed.'),
    [runMutation, bundle.shareCapital, applicationId, syncApplicationMeta]
  );

  // Module 3: Shareholders CRUD
  const addShareholder = useCallback(
    async (item) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await createRecord(COLLECTIONS.SHAREHOLDERS, {
          ...item,
          applicationId: appId,
        });
        setBundle((prev) => ({
          ...prev,
          shareholders: [...prev.shareholders, saved],
        }));
        await syncApplicationMeta(appId, { completedSteps: { shareholders: true } });
        return saved;
      }, 'Shareholder added.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  const editShareholder = useCallback(
    async (id, item) =>
      runMutation(async () => {
        const saved = await updateRecord(COLLECTIONS.SHAREHOLDERS, id, item);
        setBundle((prev) => ({
          ...prev,
          shareholders: prev.shareholders.map((s) => (s.id === id ? { ...s, ...saved } : s)),
        }));
        return saved;
      }, 'Shareholder updated.'),
    [runMutation]
  );

  const removeShareholder = useCallback(
    async (id) =>
      runMutation(async () => {
        await deleteRecord(COLLECTIONS.SHAREHOLDERS, id);
        const remaining = bundle.shareholders.filter((s) => s.id !== id);
        setBundle((prev) => ({ ...prev, shareholders: remaining }));
        if (applicationId) {
          await syncApplicationMeta(applicationId, {
            completedSteps: { shareholders: remaining.length > 0 },
          });
        }
      }, 'Shareholder removed.'),
    [runMutation, bundle.shareholders, applicationId, syncApplicationMeta]
  );

  // Module 4: Directors CRUD & Secretary
  const addDirector = useCallback(
    async (item) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await createRecord(COLLECTIONS.DIRECTORS, {
          ...item,
          applicationId: appId,
        });
        setBundle((prev) => ({
          ...prev,
          directors: [...prev.directors, saved],
        }));
        return saved;
      }, 'Director added.'),
    [runMutation, ensureApplicationId]
  );

  const editDirector = useCallback(
    async (id, item) =>
      runMutation(async () => {
        const saved = await updateRecord(COLLECTIONS.DIRECTORS, id, item);
        setBundle((prev) => ({
          ...prev,
          directors: prev.directors.map((d) => (d.id === id ? { ...d, ...saved } : d)),
        }));
        return saved;
      }, 'Director updated.'),
    [runMutation]
  );

  const removeDirector = useCallback(
    async (id) =>
      runMutation(async () => {
        await deleteRecord(COLLECTIONS.DIRECTORS, id);
        setBundle((prev) => ({
          ...prev,
          directors: prev.directors.filter((d) => d.id !== id),
        }));
      }, 'Director removed.'),
    [runMutation]
  );

  const saveSecretary = useCallback(
    async (data, { goNext = false } = {}) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await upsertRecord(COLLECTIONS.SECRETARIES, appId, {
          ...data,
          applicationId: appId,
        });
        setBundle((prev) => ({ ...prev, secretary: saved }));
        await syncApplicationMeta(appId, {
          currentStep: goNext ? 4 : 3,
          completedSteps: {
            'directors-secretary': bundle.directors.length > 0,
          },
        });
        if (goNext) setActiveStep(4);
        return saved;
      }, 'Directors & Company Secretary details saved.'),
    [runMutation, ensureApplicationId, syncApplicationMeta, bundle.directors.length]
  );

  // Module 5: Auditor & Accounting Records
  const saveAuditorAndAccounting = useCallback(
    async (auditorData, accountingData, { goNext = false } = {}) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const [savedAuditor, savedAccounting] = await Promise.all([
          upsertRecord(COLLECTIONS.AUDITORS, appId, {
            ...auditorData,
            applicationId: appId,
          }),
          upsertRecord(COLLECTIONS.ACCOUNTING_RECORDS, appId, {
            ...accountingData,
            applicationId: appId,
          }),
        ]);
        setBundle((prev) => ({
          ...prev,
          auditor: savedAuditor,
          accountingRecord: savedAccounting,
        }));
        await syncApplicationMeta(appId, {
          currentStep: goNext ? 5 : 4,
          completedSteps: { 'auditor-accounting': true },
        });
        if (goNext) setActiveStep(5);
        return { savedAuditor, savedAccounting };
      }, 'Auditor & Accounting Records saved.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  // Module 6: AGM Details
  const saveAgmDetails = useCallback(
    async (data, { goNext = false } = {}) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await upsertRecord(COLLECTIONS.AGM_DETAILS, appId, {
          ...data,
          applicationId: appId,
        });
        setBundle((prev) => ({ ...prev, agmDetail: saved }));
        await syncApplicationMeta(appId, {
          currentStep: goNext ? 6 : 5,
          completedSteps: { 'agm-details': true },
        });
        if (goNext) setActiveStep(6);
        return saved;
      }, 'AGM details saved.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  // Module 7: Beneficial Ownership
  const addBeneficialOwner = useCallback(
    async (item) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await createRecord(COLLECTIONS.BENEFICIAL_OWNERS, {
          ...item,
          applicationId: appId,
        });
        setBundle((prev) => ({
          ...prev,
          beneficialOwners: [...prev.beneficialOwners, saved],
        }));
        await syncApplicationMeta(appId, {
          beneficialOwnershipNotApplicable: false,
          completedSteps: { 'beneficial-ownership': true },
        });
        return saved;
      }, 'Beneficial owner added.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  const editBeneficialOwner = useCallback(
    async (id, item) =>
      runMutation(async () => {
        const saved = await updateRecord(COLLECTIONS.BENEFICIAL_OWNERS, id, item);
        setBundle((prev) => ({
          ...prev,
          beneficialOwners: prev.beneficialOwners.map((b) =>
            b.id === id ? { ...b, ...saved } : b
          ),
        }));
        return saved;
      }, 'Beneficial owner updated.'),
    [runMutation]
  );

  const removeBeneficialOwner = useCallback(
    async (id) =>
      runMutation(async () => {
        await deleteRecord(COLLECTIONS.BENEFICIAL_OWNERS, id);
        const remaining = bundle.beneficialOwners.filter((b) => b.id !== id);
        setBundle((prev) => ({ ...prev, beneficialOwners: remaining }));
        if (applicationId) {
          await syncApplicationMeta(applicationId, {
            completedSteps: {
              'beneficial-ownership':
                remaining.length > 0 || Boolean(bundle.application?.beneficialOwnershipNotApplicable),
            },
          });
        }
      }, 'Beneficial owner removed.'),
    [runMutation, bundle.beneficialOwners, bundle.application, applicationId, syncApplicationMeta]
  );

  const setBeneficialOwnershipNotApplicable = useCallback(
    async (flag) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        await syncApplicationMeta(appId, {
          beneficialOwnershipNotApplicable: Boolean(flag),
          completedSteps: {
            'beneficial-ownership': Boolean(flag) || bundle.beneficialOwners.length > 0,
          },
        });
      }, flag ? 'Recorded declaration of no registrable beneficial owners.' : 'Updated beneficial ownership status.'),
    [runMutation, ensureApplicationId, syncApplicationMeta, bundle.beneficialOwners.length]
  );

  // Module 8: Attachments (Firebase Storage + Firestore)
  const uploadAttachment = useCallback(
    async (file, category, notes, onProgress) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const uploaded = await uploadAttachmentFile(appId, file, onProgress);
        const saved = await createRecord(COLLECTIONS.ATTACHMENTS, {
          applicationId: appId,
          category,
          notes: notes || '',
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType,
          storagePath: uploaded.storagePath,
          downloadUrl: uploaded.downloadUrl,
          uploadedAtIso: new Date().toISOString(),
        });
        setBundle((prev) => ({
          ...prev,
          attachments: [...prev.attachments, saved],
        }));
        await syncApplicationMeta(appId, { completedSteps: { attachments: true } });
        return saved;
      }, `Uploaded "${file.name}" to Firebase Storage.`),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  const removeAttachment = useCallback(
    async (attachment) =>
      runMutation(async () => {
        if (attachment.storagePath) {
          try {
            await deleteAttachmentFile(attachment.storagePath);
          } catch (storageErr) {
            // Proceed to clean Firestore metadata if storage object was already removed
            console.warn('Storage file cleanup note:', storageErr);
          }
        }
        await deleteRecord(COLLECTIONS.ATTACHMENTS, attachment.id);
        const remaining = bundle.attachments.filter((a) => a.id !== attachment.id);
        setBundle((prev) => ({ ...prev, attachments: remaining }));
        if (applicationId) {
          await syncApplicationMeta(applicationId, {
            completedSteps: { attachments: remaining.length > 0 },
          });
        }
      }, 'Attachment deleted.'),
    [runMutation, bundle.attachments, applicationId, syncApplicationMeta]
  );

  // Module 9: Declaration
  const saveDeclaration = useCallback(
    async (data, { goNext = false } = {}) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const saved = await upsertRecord(COLLECTIONS.DECLARATIONS, appId, {
          ...data,
          applicationId: appId,
        });
        setBundle((prev) => ({ ...prev, declaration: saved }));
        await syncApplicationMeta(appId, {
          currentStep: goNext ? 9 : 8,
          completedSteps: { declaration: true },
        });
        if (goNext) setActiveStep(9);
        return saved;
      }, 'Statutory declaration saved.'),
    [runMutation, ensureApplicationId, syncApplicationMeta]
  );

  // Module 10: Review & Submit
  const submitApplication = useCallback(
    async (reviewNotes = '') =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const { isReady } = evaluateBundleReadiness(bundle);
        if (!isReady) {
          throw new Error('Complete all required Form 15 sections before submitting.');
        }
        const submittedAtIso = new Date().toISOString();
        const receiptNumber =
          bundle.submissionRecord?.receiptNumber ||
          bundle.application?.submissionReceiptNumber ||
          generateReferenceCode('F15-SUB');

        const subRecord = await upsertRecord(COLLECTIONS.SUBMISSION_RECORDS, appId, {
          applicationId: appId,
          receiptNumber,
          referenceNumber: bundle.application?.referenceNumber || appId,
          companyName: bundle.company?.companyName || '',
          registrationNumber: bundle.company?.registrationNumber || '',
          reviewNotes,
          submittedAt: submittedAtIso,
          channel: 'Internal Form 15 Portal Record (No official Registrar API integration)',
          status: 'Submitted — Pending Payment Record',
        });

        setBundle((prev) => ({ ...prev, submissionRecord: subRecord }));
        await syncApplicationMeta(appId, {
          status: 'Submitted (Pending Payment)',
          submissionReceiptNumber: receiptNumber,
          submittedAt: submittedAtIso,
          currentStep: 10,
          completedSteps: { 'review-submit': true },
        });
        setActiveStep(10);
        return subRecord;
      }, 'Form 15 application validated and locked for payment recording.'),
    [runMutation, ensureApplicationId, bundle, syncApplicationMeta]
  );

  // Module 11: Payment
  const recordPayment = useCallback(
    async (paymentData) =>
      runMutation(async () => {
        const appId = await ensureApplicationId();
        const paidAtIso = new Date().toISOString();
        const savedPayment = await createRecord(COLLECTIONS.PAYMENTS, {
          ...paymentData,
          applicationId: appId,
          paidAt: paidAtIso,
          status: 'Recorded',
          gatewayNote: 'Manual / local payment reference record (no live payment gateway)',
        });

        const receiptNumber =
          bundle.submissionRecord?.receiptNumber ||
          bundle.application?.submissionReceiptNumber ||
          generateReferenceCode('F15-REC');

        const updatedSubmission = await upsertRecord(COLLECTIONS.SUBMISSION_RECORDS, appId, {
          applicationId: appId,
          receiptNumber,
          referenceNumber: bundle.application?.referenceNumber || appId,
          companyName: bundle.company?.companyName || '',
          registrationNumber: bundle.company?.registrationNumber || '',
          paymentId: savedPayment.id,
          paymentReference: savedPayment.referenceNumber,
          paymentMethod: savedPayment.paymentMethod,
          amountPaid: Number(savedPayment.amount),
          currency: savedPayment.currency || 'USD',
          submittedAt: bundle.submissionRecord?.submittedAt || paidAtIso,
          confirmedAt: paidAtIso,
          channel: 'Internal Form 15 Portal Record (No official Registrar API integration)',
          status: 'Completed & Recorded',
        });

        setBundle((prev) => ({
          ...prev,
          payments: [savedPayment, ...prev.payments],
          submissionRecord: updatedSubmission,
        }));

        await syncApplicationMeta(appId, {
          status: 'Completed',
          paymentStatus: 'Recorded',
          submissionReceiptNumber: receiptNumber,
          currentStep: 11,
          completedSteps: {
            payment: true,
            'submission-confirmation': true,
          },
        });
        setActiveStep(11);
        return { savedPayment, updatedSubmission };
      }, 'Payment record saved and Submission Confirmation generated.'),
    [runMutation, ensureApplicationId, bundle.submissionRecord, bundle.application, bundle.company, syncApplicationMeta]
  );

  // Delete entire saved application
  const removeApplication = useCallback(
    async (id) =>
      runMutation(async () => {
        await deleteApplicationCascade(id);
        const list = await refreshApplicationsList();
        if (applicationId === id) {
          if (list.length > 0) {
            const nextLoaded = await loadFullApplicationBundle(list[0].id);
            setApplicationId(list[0].id);
            setBundle(nextLoaded);
            setActiveStep(0);
          } else {
            setApplicationId(null);
            setBundle(EMPTY_BUNDLE);
            setActiveStep(0);
          }
        }
      }, 'Form 15 application deleted from Firestore.'),
    [runMutation, refreshApplicationsList, applicationId]
  );

  // Generic Save Draft for list/current step
  const saveCurrentDraft = useCallback(
    async (stepId) =>
      runMutation(async () => {
        const appId = await ensureApplicationId({
          companyName: bundle.company?.companyName || '',
          registrationNumber: bundle.company?.registrationNumber || '',
        });
        await syncApplicationMeta(appId, {
          currentStep: activeStep,
          lastSavedStep: stepId,
        });
      }, 'Draft saved.'),
    [runMutation, ensureApplicationId, bundle.company, syncApplicationMeta, activeStep]
  );

  const readiness = useMemo(() => evaluateBundleReadiness(bundle), [bundle]);

  const moduleCompletionMap = useMemo(() => {
    const map = {};
    readiness.checks.forEach((c) => {
      map[c.id] = c.valid;
    });
    map['review-submit'] = Boolean(
      bundle.application?.completedSteps?.['review-submit'] || bundle.submissionRecord
    );
    map.payment = bundle.payments.length > 0;
    map['submission-confirmation'] = Boolean(
      bundle.submissionRecord && bundle.payments.length > 0
    );
    return map;
  }, [readiness.checks, bundle.application, bundle.submissionRecord, bundle.payments.length]);

  const completedCount = useMemo(
    () => FORM15_MODULES.filter((m) => moduleCompletionMap[m.id]).length,
    [moduleCompletionMap]
  );

  const progressPercent = Math.round((completedCount / FORM15_MODULES.length) * 100);

  const goToStep = useCallback((index) => {
    const clamped = Math.max(0, Math.min(FORM15_MODULES.length - 1, index));
    setActiveStep(clamped);
    setActiveView('form');
    setMobileMenuOpen(false);
  }, []);

  const openDashboard = useCallback(() => {
    setActiveView('dashboard');
    setMobileMenuOpen(false);
  }, []);

  const value = {
    activeView,
    setActiveView,
    openDashboard,
    activeStep,
    goToStep,
    nextStep: () => goToStep(activeStep + 1),
    prevStep: () => goToStep(activeStep - 1),
    applicationsList,
    applicationId,
    bundle,
    loading,
    saving,
    error,
    flashes,
    addFlash,
    dismissFlash,
    savedFilingsOpen,
    setSavedFilingsOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    readiness,
    moduleCompletionMap,
    completedCount,
    progressPercent,
    startNewApplication,
    loadApplication,
    removeApplication,
    saveCurrentDraft,
    saveCompanyDetails,
    addShareCapital,
    editShareCapital,
    removeShareCapital,
    addShareholder,
    editShareholder,
    removeShareholder,
    addDirector,
    editDirector,
    removeDirector,
    saveSecretary,
    saveAuditorAndAccounting,
    saveAgmDetails,
    addBeneficialOwner,
    editBeneficialOwner,
    removeBeneficialOwner,
    setBeneficialOwnershipNotApplicable,
    uploadAttachment,
    removeAttachment,
    saveDeclaration,
    submitApplication,
    recordPayment,
  };

  return <Form15Context.Provider value={value}>{children}</Form15Context.Provider>;
}

export function useForm15() {
  const ctx = useContext(Form15Context);
  if (!ctx) {
    throw new Error('useForm15 must be used inside Form15Provider.');
  }
  return ctx;
}
