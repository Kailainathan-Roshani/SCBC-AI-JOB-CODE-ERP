import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FORM06_MODULES } from '../constants/formModules';
import { isFirebaseConfigured } from '../firebase/config';
import {
  COLLECTIONS,
  deleteNoticeCascade,
  deleteRecord,
  listCollection,
  loadFullNotice,
  upsertRecord,
} from '../firebase/firestoreService';
import { deleteDocumentFile, uploadDocumentFile } from '../firebase/storageService';
import { computeCapital } from '../utils/calculations';
import { makeReference, roundMoney, toNumber, uid } from '../utils/formatters';
import {
  allocationsComplete,
  capitalComplete,
  companyComplete,
  documentsComplete,
  hasErrors,
  issueComplete,
  shareholdersComplete,
  validateAllocation,
  validateCapital,
  validateCompany,
  validateDocumentFile,
  validateDocumentFileContent,
  validateShareholder,
  validateShareIssue,
} from '../utils/validation';

const CACHE_KEY = 'form06-cache-v1';
const Form06Context = createContext(null);

function emptyBundle() {
  return {
    application: null,
    company: null,
    shareIssue: null,
    capital: null,
    shareholders: [],
    allocations: [],
    documents: [],
  };
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function cleanText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function summaryApplication(previous, bundle) {
  const figures = computeCapital({
    shareIssue: bundle.shareIssue,
    allocations: bundle.allocations,
    previousStatedCapital: bundle.capital?.previousStatedCapital || 0,
  });
  return {
    referenceNumber: previous?.referenceNumber || makeReference(),
    status: previous?.status || 'Draft',
    companyName: cleanText(bundle.company?.companyName),
    registrationNumber: cleanText(bundle.company?.registrationNumber),
    issueDate: bundle.shareIssue?.shareIssueDate || '',
    shareType: bundle.shareIssue?.shareType || '',
    totalSharesIssued: figures.issuedShares,
    shareValue: figures.price,
    previousStatedCapital: figures.previousStatedCapital,
    newlyIssuedShareValue: figures.newlyIssuedShareValue,
    totalNewCapital: figures.totalNewCapital,
    updatedStatedCapital: figures.updatedStatedCapital,
    shareholderCount: bundle.shareholders.length,
    createdAtIso: previous?.createdAtIso || new Date().toISOString(),
  };
}

function upsertList(list, item) {
  const index = list.findIndex((row) => row.id === item.id);
  if (index === -1) return [item, ...list];
  const next = list.slice();
  next[index] = { ...next[index], ...item };
  return next;
}

export function Form06Provider({ children }) {
  const [bundle, setBundle] = useState(emptyBundle);
  const [applicationId, setApplicationId] = useState(null);
  const [applications, setApplications] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [activeStep, setActiveStep] = useState(-1);
  const [formEpoch, setFormEpoch] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [flashes, setFlashes] = useState([]);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filingsOpen, setFilingsOpen] = useState(false);
  const [ready, setReady] = useState(false);

  const bundleRef = useRef(bundle);
  const applicationIdRef = useRef(applicationId);
  const noticesRef = useRef({});
  const saveHandlerRef = useRef(null);
  const submittingRef = useRef(false);
  bundleRef.current = bundle;
  applicationIdRef.current = applicationId;

  const addFlash = useCallback((message, type = 'info') => {
    const id = uid('flash');
    setFlashes((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setFlashes((prev) => prev.filter((item) => item.id !== id));
    }, 4800);
  }, []);

  const dismissFlash = useCallback((id) => {
    setFlashes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const replaceWorkspace = useCallback((id, nextBundle, step) => {
    setApplicationId(id);
    applicationIdRef.current = id;
    setBundle(nextBundle);
    bundleRef.current = nextBundle;
    setFormEpoch((value) => value + 1);
    if (typeof step === 'number') setActiveStep(step);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      setLoading(true);
      const cached = readCache();
      noticesRef.current = cached?.notices || {};
      if (cached?.applicationId && cached?.bundle) {
        noticesRef.current[cached.applicationId] = { ...emptyBundle(), ...cached.bundle };
      }
      try {
        if (isFirebaseConfigured) {
          const [apps, subs] = await Promise.all([
            listCollection(COLLECTIONS.APPLICATIONS),
            listCollection(COLLECTIONS.SUBMISSIONS),
          ]);
          if (cancelled) return;
          const merged = apps.slice();
          (cached?.applications || []).forEach((item) => {
            if (item?.id && !merged.some((row) => row.id === item.id)) merged.push(item);
          });
          setApplications(merged);
          setSubmissions(subs.length ? subs : (cached?.submissions || []));
          const lastId = cached?.applicationId;
          if (lastId && apps.some((item) => item.id === lastId)) {
            const loaded = await loadFullNotice(lastId);
            if (!cancelled) {
              const next = { ...emptyBundle(), ...loaded };
              noticesRef.current[lastId] = next;
              replaceWorkspace(lastId, next, -1);
            }
          } else if (cached?.bundle) {
            replaceWorkspace(cached.applicationId || null, { ...emptyBundle(), ...cached.bundle }, -1);
          }
        } else if (cached?.bundle) {
          setApplications(cached.applications || []);
          setSubmissions(cached.submissions || []);
          replaceWorkspace(cached.applicationId || null, { ...emptyBundle(), ...cached.bundle }, -1);
        }
        if (!cancelled) setError('');
      } catch (err) {
        if (cancelled) return;
        if (cached?.bundle) {
          setApplications(cached.applications || []);
          setSubmissions(cached.submissions || []);
          replaceWorkspace(cached.applicationId || null, { ...emptyBundle(), ...cached.bundle }, -1);
        }
        const message = err?.message || 'Firestore could not be reached.';
        setError(message);
        addFlash(message, 'error');
      } finally {
        if (!cancelled) {
          setLoading(false);
          setReady(true);
        }
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [addFlash, replaceWorkspace]);

  const rememberCurrent = useCallback(() => {
    const id = applicationIdRef.current;
    if (id) noticesRef.current[id] = bundleRef.current;
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (applicationId) noticesRef.current[applicationId] = bundle;
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      applicationId,
      bundle,
      applications,
      submissions,
      activeStep,
      notices: noticesRef.current,
    }));
  }, [ready, applicationId, bundle, applications, submissions, activeStep]);

  const persistNotice = useCallback(async (nextBundle, { status } = {}) => {
    const id = applicationIdRef.current || uid('f06');
    const application = summaryApplication(nextBundle.application, nextBundle);
    if (status) application.status = status;
    application.updatedAtIso = new Date().toISOString();
    const savedBundle = { ...nextBundle, application: { id, ...application } };
    noticesRef.current[id] = savedBundle;

    setApplicationId(id);
    applicationIdRef.current = id;
    setBundle(savedBundle);
    bundleRef.current = savedBundle;
    setApplications((prev) => upsertList(prev, savedBundle.application));

    if (!isFirebaseConfigured) return { id, mode: 'local' };

    try {
      await upsertRecord(COLLECTIONS.APPLICATIONS, id, application);
      if (savedBundle.company && companyComplete(savedBundle.company)) {
        await upsertRecord(COLLECTIONS.COMPANIES, id, {
          applicationId: id,
          companyName: cleanText(savedBundle.company.companyName),
          registrationNumber: cleanText(savedBundle.company.registrationNumber),
          companyAddress: cleanText(savedBundle.company.companyAddress),
          companyType: savedBundle.company.companyType,
          incorporationDate: savedBundle.company.incorporationDate,
        });
      }
      if (savedBundle.shareIssue && issueComplete(savedBundle.shareIssue, savedBundle.company)) {
        await upsertRecord(COLLECTIONS.SHARE_ISSUES, id, {
          applicationId: id,
          shareIssueDate: savedBundle.shareIssue.shareIssueDate,
          shareType: savedBundle.shareIssue.shareType,
          totalSharesIssued: Number(savedBundle.shareIssue.totalSharesIssued),
          shareValue: Number(savedBundle.shareIssue.shareValue),
          issueReason: savedBundle.shareIssue.issueReason,
        });
      }
      await Promise.all(savedBundle.shareholders.filter((row) => !hasErrors(validateShareholder(row))).map((row) => (
        upsertRecord(COLLECTIONS.SHAREHOLDERS, row.id, {
          applicationId: id,
          fullName: cleanText(row.fullName),
          nicOrPassport: cleanText(row.nicOrPassport).toUpperCase(),
          address: cleanText(row.address),
          phone: String(row.phone || '').replace(/[\s-]/g, ''),
          email: String(row.email || '').trim(),
        })
      )));
      await Promise.all(savedBundle.allocations.map((row) => (
        upsertRecord(COLLECTIONS.ALLOCATIONS, row.id, {
          applicationId: id,
          shareholderId: row.shareholderId,
          shareholderName: row.shareholderName || '',
          sharesAllocated: Number(row.sharesAllocated),
          shareType: row.shareType,
          allocationDate: row.allocationDate,
          consideration: roundMoney(toNumber(row.sharesAllocated) * toNumber(savedBundle.shareIssue?.shareValue)),
        })
      )));
      if (savedBundle.capital && !hasErrors(validateCapital(savedBundle.capital.previousStatedCapital))) {
        const figures = computeCapital({
          shareIssue: savedBundle.shareIssue,
          allocations: savedBundle.allocations,
          previousStatedCapital: savedBundle.capital.previousStatedCapital,
        });
        await upsertRecord(COLLECTIONS.CAPITAL, id, {
          applicationId: id,
          previousStatedCapital: figures.previousStatedCapital,
          newlyIssuedShareValue: figures.newlyIssuedShareValue,
          totalNewCapital: figures.totalNewCapital,
          updatedStatedCapital: figures.updatedStatedCapital,
        });
      }
      setError('');
      return { id, mode: 'cloud' };
    } catch (err) {
      const message = err?.message || 'Cloud Firestore rejected the update.';
      setError(message);
      throw new Error(`Saved on this device, but Cloud Firestore rejected the update. ${message}`);
    }
  }, []);

  const cloudLabel = (mode, cloudText, localText) => (
    mode === 'cloud' ? cloudText : `${localText} Add Firebase keys in .env to sync with Cloud Firestore.`
  );

  const runSave = useCallback(async (work, successText) => {
    setSaving(true);
    try {
      const result = await work();
      addFlash(successText(result), 'success');
      return true;
    } catch (err) {
      addFlash(err.message || 'The record could not be saved.', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  }, [addFlash]);

  const saveCompany = useCallback(async (company, { goNext = false } = {}) => {
    const errors = validateCompany(company);
    if (hasErrors(errors)) {
      addFlash('Please fix the highlighted company fields.', 'error');
      return false;
    }
    const normalized = cleanText(company.companyName).toLowerCase();
    let duplicate = applications.some((row) => cleanText(row.companyName).toLowerCase() === normalized);
    if (isFirebaseConfigured && !duplicate) {
      try {
        const companies = await listCollection(COLLECTIONS.COMPANIES);
        duplicate = companies.some((row) => row.applicationId !== applicationIdRef.current
          && cleanText(row.companyName).toLowerCase() === normalized);
      } catch (err) {
        addFlash(err.message || 'Company duplicate checking could not be completed.', 'error');
      }
    }
    if (duplicate) {
      addFlash('This company name already exists.', 'error');
      return false;
    }
    return runSave(async () => {
      const result = await persistNotice({
        ...bundleRef.current,
        company: {
          companyName: cleanText(company.companyName),
          registrationNumber: cleanText(company.registrationNumber),
          companyAddress: cleanText(company.companyAddress),
          companyType: company.companyType,
          incorporationDate: company.incorporationDate,
        },
      });
      if (goNext) setActiveStep(1);
      return result;
    }, (result) => cloudLabel(result.mode, 'Company details saved to Firestore.', 'Company details saved on this device.'));
  }, [addFlash, applications, persistNotice, runSave]);

  const saveShareIssue = useCallback((shareIssue, { goNext = false } = {}) => {
    const errors = validateShareIssue(shareIssue, bundleRef.current.company);
    if (hasErrors(errors)) {
      addFlash('Please fix the highlighted share issue fields.', 'error');
      return Promise.resolve(false);
    }
    return runSave(async () => {
      const result = await persistNotice({
        ...bundleRef.current,
        shareIssue: {
          shareIssueDate: shareIssue.shareIssueDate,
          shareType: shareIssue.shareType,
          totalSharesIssued: Number(shareIssue.totalSharesIssued),
          shareValue: Number(shareIssue.shareValue),
          issueReason: shareIssue.issueReason,
        },
      });
      if (goNext) setActiveStep(2);
      return result;
    }, (result) => cloudLabel(result.mode, 'Share issue details saved to Firestore.', 'Share issue details saved on this device.'));
  }, [addFlash, persistNotice, runSave]);

  const saveShareholder = useCallback(async (data, editingId) => {
    const errors = validateShareholder(data);
    if (hasErrors(errors)) {
      addFlash('Please fix the highlighted shareholder fields.', 'error');
      return { ok: false, errors };
    }

    const nic = cleanText(data.nicOrPassport).toUpperCase();
    const email = String(data.email || '').trim().toLowerCase();
    const phone = String(data.phone || '').replace(/\s|-/g, '');
    let duplicateField = null;

    bundleRef.current.shareholders.forEach((row) => {
      if (row.id === editingId) return;
      if (cleanText(row.nicOrPassport).toUpperCase() === nic) duplicateField = 'nicOrPassport';
      if (email && String(row.email || '').trim().toLowerCase() === email) duplicateField = 'email';
      if (phone && String(row.phone || '').replace(/\s|-/g, '') === phone) duplicateField = 'phone';
    });

    if (isFirebaseConfigured) {
      try {
        const records = await listCollection(COLLECTIONS.SHAREHOLDERS);
        records.forEach((row) => {
          if (row.applicationId === applicationIdRef.current) return;
          if (cleanText(row.nicOrPassport).toUpperCase() === nic) duplicateField = 'nicOrPassport';
          if (email && String(row.email || '').trim().toLowerCase() === email) duplicateField = 'email';
          if (phone && String(row.phone || '').replace(/\s|-/g, '') === phone) duplicateField = 'phone';
        });
      } catch (err) {
        addFlash(err.message || 'Duplicate shareholder checking could not be completed.', 'error');
      }
    }

    if (duplicateField) {
      const messages = {
        nicOrPassport: 'This NIC number is already in use.',
        email: 'This email address is already in use.',
        phone: 'This phone number is already in use.',
      };
      addFlash(messages[duplicateField], 'error');
      return { ok: false, errors: { ...errors, [duplicateField]: messages[duplicateField] } };
    }

    const record = {
      id: editingId || uid('sh'),
      fullName: cleanText(data.fullName),
      nicOrPassport: nic,
      address: cleanText(data.address),
      phone,
      email,
    };
    const shareholders = editingId
      ? bundleRef.current.shareholders.map((row) => (row.id === editingId ? record : row))
      : [...bundleRef.current.shareholders, record];
    const allocations = bundleRef.current.allocations.map((row) => (
      row.shareholderId === record.id ? { ...row, shareholderName: record.fullName } : row
    ));
    return runSave(async () => {
      const result = await persistNotice({ ...bundleRef.current, shareholders, allocations });
      return result;
    }, (result) => cloudLabel(
      result.mode,
      editingId ? 'Shareholder updated in Firestore.' : 'Shareholder saved to Firestore.',
      editingId ? 'Shareholder updated on this device.' : 'Shareholder saved on this device.'
    )).then((ok) => ({ ok, errors: {} }));
  }, [addFlash, persistNotice, runSave]);

  const deleteShareholder = useCallback(async (id) => {
    const holder = bundleRef.current.shareholders.find((row) => row.id === id);
    if (!holder) return;
    if (!window.confirm(`Remove ${holder.fullName} and any allocations for this shareholder?`)) return;
    const removedAllocations = bundleRef.current.allocations.filter((row) => row.shareholderId === id);
    const next = {
      ...bundleRef.current,
      shareholders: bundleRef.current.shareholders.filter((row) => row.id !== id),
      allocations: bundleRef.current.allocations.filter((row) => row.shareholderId !== id),
    };
    const ok = await runSave(
      () => persistNotice(next),
      (result) => cloudLabel(result.mode, 'Shareholder removed from Firestore.', 'Shareholder removed on this device.')
    );
    if (ok && isFirebaseConfigured) {
      try {
        await deleteRecord(COLLECTIONS.SHAREHOLDERS, id);
        await Promise.all(removedAllocations.map((row) => deleteRecord(COLLECTIONS.ALLOCATIONS, row.id)));
      } catch (err) {
        addFlash(err.message || 'The shareholder could not be deleted from Firestore.', 'error');
      }
    }
  }, [addFlash, persistNotice, runSave]);

  const saveAllocation = useCallback((data, editingId) => {
    const current = bundleRef.current;
    const errors = validateAllocation(data, {
      shareholders: current.shareholders,
      allocations: current.allocations,
      shareIssue: current.shareIssue,
      ignoreId: editingId,
    });
    if (hasErrors(errors)) {
      addFlash('Please fix the highlighted allocation fields.', 'error');
      return Promise.resolve({ ok: false, errors });
    }
    const holder = current.shareholders.find((row) => row.id === data.shareholderId);
    const record = {
      id: editingId || uid('alloc'),
      shareholderId: data.shareholderId,
      shareholderName: holder?.fullName || '',
      sharesAllocated: Number(data.sharesAllocated),
      shareType: data.shareType,
      allocationDate: data.allocationDate,
    };
    const allocations = editingId
      ? current.allocations.map((row) => (row.id === editingId ? record : row))
      : [...current.allocations, record];
    return runSave(
      () => persistNotice({ ...current, allocations }),
      (result) => cloudLabel(
        result.mode,
        editingId ? 'Allocation updated in Firestore.' : 'Allocation saved to Firestore.',
        editingId ? 'Allocation updated on this device.' : 'Allocation saved on this device.'
      )
    ).then((ok) => ({ ok, errors: {} }));
  }, [addFlash, persistNotice, runSave]);

  const deleteAllocation = useCallback(async (id) => {
    if (!window.confirm('Remove this share allocation?')) return;
    const next = {
      ...bundleRef.current,
      allocations: bundleRef.current.allocations.filter((row) => row.id !== id),
    };
    const ok = await runSave(
      () => persistNotice(next),
      (result) => cloudLabel(result.mode, 'Allocation removed from Firestore.', 'Allocation removed on this device.')
    );
    if (ok && isFirebaseConfigured) {
      try {
        await deleteRecord(COLLECTIONS.ALLOCATIONS, id);
      } catch (err) {
        addFlash(err.message || 'The allocation could not be deleted from Firestore.', 'error');
      }
    }
  }, [addFlash, persistNotice, runSave]);

  const saveCapital = useCallback((previousStatedCapital, { goNext = false } = {}) => {
    const errors = validateCapital(previousStatedCapital);
    if (hasErrors(errors)) {
      addFlash('Enter the previous stated capital before continuing.', 'error');
      return Promise.resolve(false);
    }
    const figures = computeCapital({
      shareIssue: bundleRef.current.shareIssue,
      allocations: bundleRef.current.allocations,
      previousStatedCapital,
    });
    return runSave(async () => {
      const result = await persistNotice({
        ...bundleRef.current,
        capital: {
          previousStatedCapital: figures.previousStatedCapital,
          newlyIssuedShareValue: figures.newlyIssuedShareValue,
          totalNewCapital: figures.totalNewCapital,
          updatedStatedCapital: figures.updatedStatedCapital,
        },
      });
      if (goNext) setActiveStep(5);
      return result;
    }, (result) => cloudLabel(result.mode, 'Share capital saved to Firestore.', 'Share capital saved on this device.'));
  }, [addFlash, persistNotice, runSave]);

  const uploadDocument = useCallback(async (file, category) => {
    const errors = await validateDocumentFileContent(file, category);
    if (hasErrors(errors)) {
      addFlash(errors.file || errors.category || 'Choose a valid document.', 'error');
      return { ok: false, errors };
    }
    if (!applicationIdRef.current || !bundleRef.current.company) {
      addFlash('Save the company details before uploading documents.', 'error');
      return { ok: false, errors: { file: 'Save the company details first.' } };
    }
    if (!isFirebaseConfigured) {
      addFlash('Firebase Storage is not configured. Add the storage bucket in .env.', 'error');
      return { ok: false, errors: { file: 'Firebase Storage is not configured.' } };
    }
    setSaving(true);
    setUploadProgress(0);
    try {
      const id = applicationIdRef.current;
      const uploaded = await uploadDocumentFile(id, file, setUploadProgress);
      const record = {
        id: uid('doc'),
        applicationId: id,
        category,
        ...uploaded,
        uploadedAtIso: new Date().toISOString(),
      };
      await upsertRecord(COLLECTIONS.DOCUMENTS, record.id, record);
      const documents = [...bundleRef.current.documents, record];
      const next = { ...bundleRef.current, documents };
      setBundle(next);
      bundleRef.current = next;
      addFlash('Document uploaded to Firebase Storage.', 'success');
      setError('');
      return { ok: true, errors: {} };
    } catch (err) {
      const message = err?.message || 'The document could not be uploaded.';
      setError(message);
      addFlash(message, 'error');
      return { ok: false, errors: { file: message } };
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  }, [addFlash]);

  const deleteDocument = useCallback(async (id) => {
    const document = bundleRef.current.documents.find((item) => item.id === id);
    if (!document) return;
    if (!window.confirm(`Delete ${document.fileName}?`)) return;
    setSaving(true);
    try {
      if (isFirebaseConfigured) {
        try {
          await deleteDocumentFile(document.storagePath);
        } catch (err) {
          if (!String(err?.code || err?.message || '').includes('object-not-found')) {
            throw err;
          }
        }
        await deleteRecord(COLLECTIONS.DOCUMENTS, id);
      }
      const documents = bundleRef.current.documents.filter((item) => item.id !== id);
      const next = { ...bundleRef.current, documents };
      setBundle(next);
      bundleRef.current = next;
      addFlash('Document deleted.', 'success');
    } catch (err) {
      addFlash(err.message || 'The document could not be deleted.', 'error');
    } finally {
      setSaving(false);
    }
  }, [addFlash]);

  const recordSubmission = useCallback(async () => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    const current = bundleRef.current;
    if (!companyComplete(current.company)
      || !issueComplete(current.shareIssue, current.company)
      || !shareholdersComplete(current.shareholders)
      || !allocationsComplete(current.allocations, current.shareholders, current.shareIssue)
      || !capitalComplete(current.capital, current.shareIssue)) {
      addFlash('Complete company, share issue, shareholders, allocation, and capital before recording Form 06.', 'error');
      submittingRef.current = false;
      return false;
    }
    setSaving(true);
    try {
      const result = await persistNotice(bundleRef.current, { status: 'Submitted' });
      const saved = bundleRef.current;
      const figures = computeCapital({
        shareIssue: saved.shareIssue,
        allocations: saved.allocations,
        previousStatedCapital: saved.capital?.previousStatedCapital || 0,
      });
      const submission = {
        applicationId: result.id,
        referenceNumber: saved.application.referenceNumber,
        companyName: saved.application.companyName,
        registrationNumber: saved.application.registrationNumber,
        issueDate: saved.shareIssue?.shareIssueDate || '',
        totalSharesIssued: figures.issuedShares,
        updatedStatedCapital: figures.updatedStatedCapital,
        shareholderCount: saved.shareholders.length,
        status: 'Submitted',
        submittedAt: new Date().toISOString(),
        snapshot: {
          company: saved.company,
          shareIssue: saved.shareIssue,
          shareholders: saved.shareholders,
          allocations: saved.allocations,
          capital: saved.capital,
          documents: saved.documents.map((item) => ({
            id: item.id,
            category: item.category,
            fileName: item.fileName,
            fileSize: item.fileSize,
            downloadUrl: item.downloadUrl,
          })),
        },
      };
      if (isFirebaseConfigured) {
        const savedSubmission = await upsertRecord(COLLECTIONS.SUBMISSIONS, uid('sub'), submission);
        setSubmissions((prev) => upsertList(prev, savedSubmission));
      } else {
        setSubmissions((prev) => upsertList(prev, { id: uid('sub'), ...submission }));
      }
      addFlash(
        isFirebaseConfigured
          ? 'Form 06 submission recorded in Firestore.'
          : 'Form 06 submission recorded on this device.',
        'success'
      );
      return true;
    } catch (err) {
      addFlash(err.message || 'Form 06 could not be recorded.', 'error');
      return false;
    } finally {
      setSaving(false);
      submittingRef.current = false;
    }
  }, [addFlash, persistNotice]);

  const loadNotice = useCallback(async (id) => {
    setSaving(true);
    try {
      rememberCurrent();
      let next = noticesRef.current[id] || null;
      if (isFirebaseConfigured) {
        try {
          const loaded = await loadFullNotice(id);
          next = { ...emptyBundle(), ...loaded };
        } catch (err) {
          if (!next) throw err;
        }
      }
      if (!next) throw new Error('This notice is not available on this device.');
      noticesRef.current[id] = next;
      replaceWorkspace(id, next);
      setFilingsOpen(false);
      setMobileMenuOpen(false);
      addFlash('Form 06 notice loaded.', 'success');
    } catch (err) {
      addFlash(err.message || 'The notice could not be loaded.', 'error');
    } finally {
      setSaving(false);
    }
  }, [addFlash, rememberCurrent, replaceWorkspace]);

  const startNewNotice = useCallback(() => {
    rememberCurrent();
    replaceWorkspace(null, emptyBundle(), 0);
    setFilingsOpen(false);
    setMobileMenuOpen(false);
    addFlash('New Form 06 notice started.', 'info');
  }, [addFlash, rememberCurrent, replaceWorkspace]);

  const removeNotice = useCallback(async (id) => {
    const item = applications.find((row) => row.id === id) || bundleRef.current.application;
    const label = item?.companyName || 'this notice';
    if (!window.confirm(`Delete ${label}? This removes its Firestore records and uploaded files.`)) return;
    setSaving(true);
    try {
      if (isFirebaseConfigured && id) {
        const stored = await deleteNoticeCascade(id);
        const localDocs = noticesRef.current[id]?.documents || [];
        const paths = [...stored, ...localDocs].map((document) => document.storagePath).filter(Boolean);
        await Promise.all([...new Set(paths)].map(async (storagePath) => {
          try {
            await deleteDocumentFile(storagePath);
          } catch {
            /* The file may already have been removed. */
          }
        }));
      }
      delete noticesRef.current[id];
      setApplications((prev) => prev.filter((row) => row.id !== id));
      setSubmissions((prev) => prev.filter((row) => row.applicationId !== id));
      if (applicationIdRef.current === id) replaceWorkspace(null, emptyBundle(), 0);
      addFlash('Form 06 notice deleted.', 'success');
    } catch (err) {
      addFlash(err.message || 'The notice could not be deleted.', 'error');
    } finally {
      setSaving(false);
    }
  }, [addFlash, applications, replaceWorkspace]);

  const goToStep = useCallback((step) => {
    setActiveStep(step);
    setMobileMenuOpen(false);
  }, []);

  const registerSaveHandler = useCallback((handler) => {
    saveHandlerRef.current = handler;
    return () => {
      if (saveHandlerRef.current === handler) saveHandlerRef.current = null;
    };
  }, []);

  const saveCurrent = useCallback(() => {
    if (saveHandlerRef.current) return saveHandlerRef.current();
    addFlash('Use Save Draft inside the open section.', 'info');
    return null;
  }, [addFlash]);

  const completion = useMemo(() => ({
    'company-details': companyComplete(bundle.company),
    'share-issue': issueComplete(bundle.shareIssue, bundle.company),
    shareholders: shareholdersComplete(bundle.shareholders),
    'share-allocation': allocationsComplete(bundle.allocations, bundle.shareholders, bundle.shareIssue || {}),
    'share-capital': capitalComplete(bundle.capital, bundle.shareIssue),
    documents: documentsComplete(bundle.documents),
    'form-generation': companyComplete(bundle.company)
      && issueComplete(bundle.shareIssue, bundle.company)
      && shareholdersComplete(bundle.shareholders)
      && allocationsComplete(bundle.allocations, bundle.shareholders, bundle.shareIssue || {})
      && capitalComplete(bundle.capital, bundle.shareIssue),
    reports: submissions.some((item) => item.applicationId === applicationId),
  }), [applicationId, bundle, submissions]);

  const completedCount = FORM06_MODULES.filter((mod) => completion[mod.id]).length;
  const progressPercent = Math.round((completedCount / FORM06_MODULES.length) * 100);
  const figures = useMemo(() => computeCapital({
    shareIssue: bundle.shareIssue,
    allocations: bundle.allocations,
    previousStatedCapital: bundle.capital?.previousStatedCapital || 0,
  }), [bundle.allocations, bundle.capital, bundle.shareIssue]);

  const value = {
    bundle,
    applicationId,
    applications,
    submissions,
    activeStep,
    formEpoch,
    loading,
    saving,
    uploadProgress,
    flashes,
    error,
    mobileMenuOpen,
    setMobileMenuOpen,
    filingsOpen,
    setFilingsOpen,
    completion,
    completedCount,
    progressPercent,
    figures,
    addFlash,
    dismissFlash,
    goToStep,
    registerSaveHandler,
    saveCurrent,
    saveCompany,
    saveShareIssue,
    saveShareholder,
    deleteShareholder,
    saveAllocation,
    deleteAllocation,
    saveCapital,
    uploadDocument,
    deleteDocument,
    recordSubmission,
    loadNotice,
    startNewNotice,
    removeNotice,
  };

  return <Form06Context.Provider value={value}>{children}</Form06Context.Provider>;
}

export function useForm06() {
  const context = useContext(Form06Context);
  if (!context) throw new Error('useForm06 must be used within Form06Provider.');
  return context;
}
