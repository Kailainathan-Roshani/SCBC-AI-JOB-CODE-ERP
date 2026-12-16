import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db, firebaseStatus } from '../firebase';
import {
  ACTIVITY_ACTIONS,
  COLLECTIONS,
  getCounterDocId,
} from '../constants/collections';
import {
  APPLICATION_STATUSES,
  canTransitionStatus,
  isDeletableApplicationStatus,
  isEditableApplicationStatus,
} from '../constants/statuses';
import { normalizeNic, toDate } from '../utils/formatters';
import {
  buildIncomePayloadForCategory,
  normalizeApplicationDoc,
} from '../utils/normalizers';
import {
  validateAllSteps,
  validateCompletion,
  validateDraftMinimum,
  validateRamisSubmission,
  validateStep4,
} from '../utils/validation';
import { recordActivity } from './activityService';
import {
  ItfcServiceError,
  createNotConfiguredError,
  getActorSnapshot,
  mapFirestoreError,
} from './firestoreErrorUtils';
import { buildRegistryKeyId } from './registryService';

function assertDbReady() {
  if (!firebaseStatus.isConfigured || !db) {
    throw createNotConfiguredError();
  }
}

function createHistoryEntry({ action, fromStatus, toStatus, remarks = '', actor }) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    action,
    fromStatus: fromStatus || null,
    toStatus: toStatus || null,
    remarks: String(remarks || '').trim(),
    actor: getActorSnapshot(actor),
    timestamp: new Date().toISOString(),
  };
}

function sortApplicationsDesc(apps) {
  return [...apps].sort((a, b) => {
    const ta =
      toDate(a.updatedAt || a.createdAt)?.getTime() || 0;
    const tb =
      toDate(b.updatedAt || b.createdAt)?.getTime() || 0;
    return tb - ta;
  });
}

function extractCounterValue(counterData = {}) {
  const candidates = [
    counterData.count,
    counterData.lastNumber,
    counterData.current,
    counterData.seq,
    counterData.value,
  ];
  for (const val of candidates) {
    if (typeof val === 'number' && !Number.isNaN(val)) {
      return val;
    }
  }
  return 0;
}

function buildCounterUpdate(existingData, nextCount, year, actor) {
  const update = {
    updatedAt: serverTimestamp(),
    updatedBy: getActorSnapshot(actor),
  };

  if (!existingData) {
    return {
      ...update,
      year,
      prefix: 'ITFC',
      count: nextCount,
      createdAt: serverTimestamp(),
    };
  }

  // Preserve the existing counter field name used in scbc-itfc
  if (typeof existingData.count === 'number') update.count = nextCount;
  else if (typeof existingData.lastNumber === 'number') update.lastNumber = nextCount;
  else if (typeof existingData.current === 'number') update.current = nextCount;
  else if (typeof existingData.seq === 'number') update.seq = nextCount;
  else if (typeof existingData.value === 'number') update.value = nextCount;
  else update.count = nextCount;

  return update;
}

function buildSanitizedPaymentPayload(payment = {}, actor) {
  const status = payment.paymentStatus || 'Unpaid';
  const feeAmount =
    payment.feeAmount === '' || payment.feeAmount === null || payment.feeAmount === undefined
      ? 0
      : Number(payment.feeAmount);
  const paidAmount =
    payment.paidAmount === '' || payment.paidAmount === null || payment.paidAmount === undefined
      ? 0
      : Number(payment.paidAmount);

  return {
    feeAmount: Number.isNaN(feeAmount) ? 0 : feeAmount,
    paymentStatus: status,
    paidAmount: Number.isNaN(paidAmount) ? 0 : paidAmount,
    paymentMethod: payment.paymentMethod || 'N/A',
    receiptNumber: String(payment.receiptNumber || '').trim(),
    paymentDate: String(payment.paymentDate || '').trim(),
    paymentNotes: String(payment.paymentNotes || '').trim(),
    updatedAt: new Date().toISOString(),
    updatedBy: getActorSnapshot(actor),
  };
}

function buildApplicationWritePayload(formData, actor) {
  const normalizedNic = normalizeNic(formData.nic);
  return {
    fullName: String(formData.fullName || '').trim(),
    nic: normalizedNic,
    phone: String(formData.phone || '').trim(),
    secondaryPhone: String(formData.secondaryPhone || '').trim(),
    email: String(formData.email || '').trim(),
    address: String(formData.address || '').trim(),
    tinNumber: String(formData.tinNumber || '').trim(),
    assessmentYear: String(formData.assessmentYear || '').trim(),
    clientNotes: String(formData.clientNotes || '').trim(),
    taxpayerCategory: formData.taxpayerCategory || '',
    incomeDetails: buildIncomePayloadForCategory(
      formData.taxpayerCategory,
      formData.incomeDetails
    ),
    supportingDocuments: formData.supportingDocuments || {},
    payment: buildSanitizedPaymentPayload(formData.payment, actor),
  };
}

export function subscribeApplications(onData, onError) {
  if (!firebaseStatus.isConfigured || !db) {
    onError?.(createNotConfiguredError());
    return () => {};
  }

  return onSnapshot(
    collection(db, COLLECTIONS.APPLICATIONS),
    (snapshot) => {
      const apps = snapshot.docs.map((d) =>
        normalizeApplicationDoc(d.id, d.data())
      );
      onData(sortApplicationsDesc(apps));
    },
    (error) => {
      onError?.(mapFirestoreError(error, 'Failed to subscribe to ITFC applications.'));
    }
  );
}

export async function fetchAllApplications() {
  assertDbReady();
  try {
    const snapshot = await getDocs(collection(db, COLLECTIONS.APPLICATIONS));
    const apps = snapshot.docs.map((d) =>
      normalizeApplicationDoc(d.id, d.data())
    );
    return sortApplicationsDesc(apps);
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to fetch ITFC applications.');
  }
}

export function subscribeApplicationById(id, onData, onError) {
  if (!firebaseStatus.isConfigured || !db) {
    onError?.(createNotConfiguredError());
    return () => {};
  }

  return onSnapshot(
    doc(db, COLLECTIONS.APPLICATIONS, id),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(normalizeApplicationDoc(snapshot.id, snapshot.data()));
    },
    (error) => {
      onError?.(mapFirestoreError(error, 'Failed to load application details.'));
    }
  );
}

export async function fetchApplicationById(id) {
  assertDbReady();
  try {
    const snapshot = await getDoc(doc(db, COLLECTIONS.APPLICATIONS, id));
    if (!snapshot.exists()) return null;
    return normalizeApplicationDoc(snapshot.id, snapshot.data());
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to fetch application.');
  }
}

export async function fetchCurrentYearCounter(year = new Date().getFullYear()) {
  assertDbReady();
  try {
    const counterId = getCounterDocId(year);
    const snap = await getDoc(doc(db, COLLECTIONS.COUNTERS, counterId));
    if (!snap.exists()) {
      return { id: counterId, exists: false, count: 0 };
    }
    const data = snap.data();
    return {
      id: counterId,
      exists: true,
      count: extractCounterValue(data),
      ...data,
    };
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to read ITFC counter.');
  }
}

/**
 * Creates a new ITFC application in `Draft` or `Pending Verification` status.
 * Atomically increments `counters/itfc_YYYY` and writes `itfc_registryKeys`.
 */
export async function createApplication(formData, { submitNow = false, actor = null } = {}) {
  assertDbReady();

  if (submitNow) {
    const validation = validateAllSteps(formData);
    if (!validation.isValid) {
      throw new ItfcServiceError(
        'Please complete all required fields across all 5 steps before submitting.',
        { code: 'itfc/validation-failed' }
      );
    }
  } else {
    const draftErrors = validateDraftMinimum(formData);
    if (Object.keys(draftErrors).length > 0) {
      throw new ItfcServiceError(Object.values(draftErrors)[0], {
        code: 'itfc/validation-failed',
      });
    }
  }

  const year = new Date().getFullYear();
  const counterId = getCounterDocId(year);
  const counterRef = doc(db, COLLECTIONS.COUNTERS, counterId);
  const newAppRef = doc(collection(db, COLLECTIONS.APPLICATIONS));
  const actorSnapshot = getActorSnapshot(actor);
  const targetStatus = submitNow
    ? APPLICATION_STATUSES.PENDING_VERIFICATION
    : APPLICATION_STATUSES.DRAFT;

  const coreFields = buildApplicationWritePayload(formData, actor);
  const registryKeyId = buildRegistryKeyId(
    coreFields.nic,
    coreFields.assessmentYear
  );

  try {
    const result = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      const existingCounterData = counterSnap.exists() ? counterSnap.data() : null;
      const currentCount = existingCounterData
        ? extractCounterValue(existingCounterData)
        : 0;
      const nextCount = currentCount + 1;
      const prefix = existingCounterData?.prefix || 'ITFC';
      const referenceNumber = `${prefix}-${year}-${String(nextCount).padStart(4, '0')}`;

      if (registryKeyId) {
        const regRef = doc(db, COLLECTIONS.REGISTRY_KEYS, registryKeyId);
        const regSnap = await transaction.get(regRef);
        if (regSnap.exists()) {
          const existingReg = regSnap.data();
          if (existingReg.applicationId && existingReg.applicationId !== newAppRef.id) {
            throw new ItfcServiceError(
              `An ITFC application already exists for NIC ${coreFields.nic} in assessment year ${coreFields.assessmentYear} (Ref: ${existingReg.referenceNumber || existingReg.applicationId}).`,
              { code: 'itfc/duplicate-registry-key' }
            );
          }
        }

        transaction.set(
          regRef,
          {
            key: registryKeyId,
            nic: coreFields.nic,
            assessmentYear: coreFields.assessmentYear,
            fullName: coreFields.fullName,
            taxpayerCategory: coreFields.taxpayerCategory,
            applicationId: newAppRef.id,
            referenceNumber,
            status: targetStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            createdBy: actorSnapshot,
          },
          { merge: true }
        );
      }

      transaction.set(
        counterRef,
        buildCounterUpdate(existingCounterData, nextCount, year, actor),
        { merge: true }
      );

      const historyEntries = [
        createHistoryEntry({
          action: submitNow
            ? ACTIVITY_ACTIONS.APPLICATION_SUBMITTED
            : ACTIVITY_ACTIONS.DRAFT_SAVED,
          fromStatus: null,
          toStatus: targetStatus,
          remarks: submitNow
            ? 'Application created and submitted for verification.'
            : 'Application created as Draft.',
          actor,
        }),
      ];

      const appDoc = {
        ...coreFields,
        referenceNumber,
        status: targetStatus,
        registryKeyId: registryKeyId || null,
        reviewInfo: {
          verifiedClientInfo: false,
          verifiedDocuments: false,
          reviewNotes: '',
          correctionRemarks: '',
          reviewedBy: null,
          reviewedAt: null,
        },
        ramisTracking: {
          ramisReferenceNumber: '',
          submissionDate: '',
          submissionNotes: '',
          submittedBy: null,
          submittedAt: null,
          completionDate: '',
          completionDetails: '',
          completedBy: null,
          completedAt: null,
        },
        reviewHistory: historyEntries,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        submittedAt: submitNow ? serverTimestamp() : null,
        createdBy: actorSnapshot,
        updatedBy: actorSnapshot,
      };

      transaction.set(newAppRef, appDoc);

      return {
        id: newAppRef.id,
        referenceNumber,
        status: targetStatus,
      };
    });

    await recordActivity({
      applicationId: result.id,
      referenceNumber: result.referenceNumber,
      clientName: coreFields.fullName,
      nic: coreFields.nic,
      taxpayerCategory: coreFields.taxpayerCategory,
      action: submitNow
        ? ACTIVITY_ACTIONS.APPLICATION_SUBMITTED
        : ACTIVITY_ACTIONS.DRAFT_SAVED,
      fromStatus: null,
      toStatus: result.status,
      summary: submitNow
        ? `Created and submitted application ${result.referenceNumber} for verification.`
        : `Saved new Draft application ${result.referenceNumber}.`,
      actor,
    });

    return result;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to create ITFC application.');
  }
}

/**
 * Updates an existing Draft or Correction Required application.
 * Supports saving Draft edits, submitting Draft -> Pending Verification,
 * and resubmitting Correction Required -> Pending Verification.
 */
export async function updateApplication(
  applicationId,
  formData,
  { submitNow = false, resubmissionNote = '', actor = null } = {}
) {
  assertDbReady();

  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);
  const coreFields = buildApplicationWritePayload(formData, actor);
  const actorSnapshot = getActorSnapshot(actor);

  try {
    const txResult = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }

      const existing = normalizeApplicationDoc(appSnap.id, appSnap.data());
      if (!isEditableApplicationStatus(existing.status)) {
        throw new ItfcServiceError(
          `Applications in "${existing.status}" status cannot be edited here.`,
          { code: 'itfc/invalid-status-edit' }
        );
      }

      const isResubmission =
        existing.status === APPLICATION_STATUSES.CORRECTION_REQUIRED && submitNow;
      const targetStatus = submitNow
        ? APPLICATION_STATUSES.PENDING_VERIFICATION
        : existing.status;

      if (submitNow) {
        if (!canTransitionStatus(existing.status, targetStatus)) {
          throw new ItfcServiceError(
            `Transition from "${existing.status}" to "${targetStatus}" is not allowed.`,
            { code: 'itfc/invalid-transition' }
          );
        }
        const validation = validateAllSteps(formData);
        if (!validation.isValid) {
          throw new ItfcServiceError(
            'Please complete all required fields before submitting.',
            { code: 'itfc/validation-failed' }
          );
        }
      } else {
        const draftErrors = validateDraftMinimum(formData);
        if (Object.keys(draftErrors).length > 0) {
          throw new ItfcServiceError(Object.values(draftErrors)[0], {
            code: 'itfc/validation-failed',
          });
        }
      }

      const oldRegKeyId =
        existing.registryKeyId ||
        buildRegistryKeyId(existing.nic, existing.assessmentYear);
      const newRegKeyId = buildRegistryKeyId(
        coreFields.nic,
        coreFields.assessmentYear
      );

      if (newRegKeyId) {
        const newRegRef = doc(db, COLLECTIONS.REGISTRY_KEYS, newRegKeyId);
        const newRegSnap = await transaction.get(newRegRef);
        if (newRegSnap.exists()) {
          const regData = newRegSnap.data();
          if (regData.applicationId && regData.applicationId !== applicationId) {
            throw new ItfcServiceError(
              `Another application (${regData.referenceNumber || regData.applicationId}) already uses NIC ${coreFields.nic} for ${coreFields.assessmentYear}.`,
              { code: 'itfc/duplicate-registry-key' }
            );
          }
        }

        if (oldRegKeyId && oldRegKeyId !== newRegKeyId) {
          const oldRegRef = doc(db, COLLECTIONS.REGISTRY_KEYS, oldRegKeyId);
          const oldRegSnap = await transaction.get(oldRegRef);
          if (
            oldRegSnap.exists() &&
            oldRegSnap.data()?.applicationId === applicationId
          ) {
            transaction.delete(oldRegRef);
          }
        }

        transaction.set(
          newRegRef,
          {
            key: newRegKeyId,
            nic: coreFields.nic,
            assessmentYear: coreFields.assessmentYear,
            fullName: coreFields.fullName,
            taxpayerCategory: coreFields.taxpayerCategory,
            applicationId,
            referenceNumber: existing.referenceNumber,
            status: targetStatus,
            updatedAt: serverTimestamp(),
            updatedBy: actorSnapshot,
          },
          { merge: true }
        );
      }

      const action = isResubmission
        ? ACTIVITY_ACTIONS.APPLICATION_RESUBMITTED
        : submitNow
          ? ACTIVITY_ACTIONS.APPLICATION_SUBMITTED
          : ACTIVITY_ACTIONS.DRAFT_UPDATED;

      const historyEntry = createHistoryEntry({
        action,
        fromStatus: existing.status,
        toStatus: targetStatus,
        remarks: isResubmission
          ? resubmissionNote || 'Corrected and resubmitted for verification.'
          : submitNow
            ? 'Submitted for admin verification.'
            : 'Draft application details updated.',
        actor,
      });

      const updatedHistory = [...(existing.reviewHistory || []), historyEntry];

      const updatePayload = {
        ...coreFields,
        status: targetStatus,
        registryKeyId: newRegKeyId || null,
        reviewHistory: updatedHistory,
        updatedAt: serverTimestamp(),
        updatedBy: actorSnapshot,
      };

      if (submitNow) {
        updatePayload.submittedAt = serverTimestamp();
        if (isResubmission) {
          updatePayload.reviewInfo = {
            ...existing.reviewInfo,
            verifiedClientInfo: false,
            verifiedDocuments: false,
            resubmissionNote: String(resubmissionNote || '').trim(),
            resubmittedAt: new Date().toISOString(),
          };
        }
      }

      transaction.set(appRef, updatePayload, { merge: true });

      return {
        id: applicationId,
        referenceNumber: existing.referenceNumber,
        fromStatus: existing.status,
        toStatus: targetStatus,
        action,
      };
    });

    await recordActivity({
      applicationId: txResult.id,
      referenceNumber: txResult.referenceNumber,
      clientName: coreFields.fullName,
      nic: coreFields.nic,
      taxpayerCategory: coreFields.taxpayerCategory,
      action: txResult.action,
      fromStatus: txResult.fromStatus,
      toStatus: txResult.toStatus,
      summary:
        txResult.action === ACTIVITY_ACTIONS.APPLICATION_RESUBMITTED
          ? `Resubmitted corrected application ${txResult.referenceNumber} for verification.`
          : txResult.action === ACTIVITY_ACTIONS.APPLICATION_SUBMITTED
            ? `Submitted application ${txResult.referenceNumber} for verification.`
            : `Updated Draft application ${txResult.referenceNumber}.`,
      remarks: resubmissionNote,
      actor,
    });

    return txResult;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to update ITFC application.');
  }
}

/**
 * Deletes an eligible Draft application and releases its registry key.
 * Applications in any non-Draft status cannot be deleted.
 */
export async function deleteDraftApplication(applicationId, actor = null) {
  assertDbReady();
  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);

  try {
    const deletedMeta = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }

      const existing = normalizeApplicationDoc(appSnap.id, appSnap.data());
      if (!isDeletableApplicationStatus(existing.status)) {
        throw new ItfcServiceError(
          `Only Draft applications can be deleted. Current status is "${existing.status}".`,
          { code: 'itfc/delete-not-allowed' }
        );
      }

      const regKeyId =
        existing.registryKeyId ||
        buildRegistryKeyId(existing.nic, existing.assessmentYear);

      if (regKeyId) {
        const regRef = doc(db, COLLECTIONS.REGISTRY_KEYS, regKeyId);
        const regSnap = await transaction.get(regRef);
        if (
          regSnap.exists() &&
          regSnap.data()?.applicationId === applicationId
        ) {
          transaction.delete(regRef);
        }
      }

      transaction.delete(appRef);
      return existing;
    });

    await recordActivity({
      applicationId,
      referenceNumber: deletedMeta.referenceNumber,
      clientName: deletedMeta.fullName,
      nic: deletedMeta.nic,
      taxpayerCategory: deletedMeta.taxpayerCategory,
      action: ACTIVITY_ACTIONS.DRAFT_DELETED,
      fromStatus: APPLICATION_STATUSES.DRAFT,
      toStatus: null,
      summary: `Deleted Draft application ${deletedMeta.referenceNumber}.`,
      actor,
    });

    return deletedMeta;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to delete Draft application.');
  }
}

/**
 * Admin review action: Approve for RAMIS Submission or Return for Correction.
 */
export async function submitAdminReview(
  applicationId,
  {
    decision, // 'approve' | 'correction'
    verifiedClientInfo = false,
    verifiedDocuments = false,
    documentVerifications = null,
    reviewNotes = '',
    correctionRemarks = '',
    actor = null,
  }
) {
  assertDbReady();

  const targetStatus =
    decision === 'approve'
      ? APPLICATION_STATUSES.READY_FOR_RAMIS
      : APPLICATION_STATUSES.CORRECTION_REQUIRED;

  if (decision === 'approve' && (!verifiedClientInfo || !verifiedDocuments)) {
    throw new ItfcServiceError(
      'Both client information verification and supporting document checklist verification must be confirmed before approving for RAMIS.',
      { code: 'itfc/verification-incomplete' }
    );
  }

  if (decision === 'correction' && !String(correctionRemarks || '').trim()) {
    throw new ItfcServiceError(
      'Correction remarks are required when returning an application for correction.',
      { code: 'itfc/remarks-required' }
    );
  }

  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);
  const actorSnapshot = getActorSnapshot(actor);

  try {
    const txResult = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }

      const existing = normalizeApplicationDoc(appSnap.id, appSnap.data());
      if (!canTransitionStatus(existing.status, targetStatus)) {
        throw new ItfcServiceError(
          `Cannot transition from "${existing.status}" to "${targetStatus}".`,
          { code: 'itfc/invalid-transition' }
        );
      }

      const updatedDocs = { ...existing.supportingDocuments };
      if (documentVerifications && typeof documentVerifications === 'object') {
        for (const [key, val] of Object.entries(documentVerifications)) {
          if (updatedDocs[key]) {
            updatedDocs[key] = {
              ...updatedDocs[key],
              verifiedByAdmin: Boolean(val.verifiedByAdmin),
              adminNote: String(val.adminNote || '').trim(),
            };
          }
        }
      }

      const action =
        decision === 'approve'
          ? ACTIVITY_ACTIONS.REVIEW_APPROVED
          : ACTIVITY_ACTIONS.CORRECTION_REQUESTED;

      const remarksText =
        decision === 'approve'
          ? String(reviewNotes || 'Verified and approved for RAMIS submission.').trim()
          : String(correctionRemarks).trim();

      const historyEntry = createHistoryEntry({
        action,
        fromStatus: existing.status,
        toStatus: targetStatus,
        remarks: remarksText,
        actor,
      });

      const updatedHistory = [...(existing.reviewHistory || []), historyEntry];

      const regKeyId =
        existing.registryKeyId ||
        buildRegistryKeyId(existing.nic, existing.assessmentYear);
      if (regKeyId) {
        transaction.set(
          doc(db, COLLECTIONS.REGISTRY_KEYS, regKeyId),
          {
            status: targetStatus,
            updatedAt: serverTimestamp(),
            updatedBy: actorSnapshot,
          },
          { merge: true }
        );
      }

      transaction.set(
        appRef,
        {
          status: targetStatus,
          supportingDocuments: updatedDocs,
          reviewInfo: {
            ...existing.reviewInfo,
            verifiedClientInfo: Boolean(verifiedClientInfo),
            verifiedDocuments: Boolean(verifiedDocuments),
            reviewNotes: String(reviewNotes || '').trim(),
            correctionRemarks:
              decision === 'correction' ? String(correctionRemarks).trim() : '',
            reviewedBy: actorSnapshot,
            reviewedAt: serverTimestamp(),
          },
          reviewHistory: updatedHistory,
          updatedAt: serverTimestamp(),
          updatedBy: actorSnapshot,
        },
        { merge: true }
      );

      return {
        existing,
        action,
        targetStatus,
        remarksText,
      };
    });

    await recordActivity({
      applicationId,
      referenceNumber: txResult.existing.referenceNumber,
      clientName: txResult.existing.fullName,
      nic: txResult.existing.nic,
      taxpayerCategory: txResult.existing.taxpayerCategory,
      action: txResult.action,
      fromStatus: txResult.existing.status,
      toStatus: txResult.targetStatus,
      summary:
        decision === 'approve'
          ? `Approved ${txResult.existing.referenceNumber} for RAMIS submission.`
          : `Returned ${txResult.existing.referenceNumber} for correction.`,
      remarks: txResult.remarksText,
      actor,
    });

    return txResult;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to save admin review decision.');
  }
}

/**
 * Updates payment tracking information with audit history and activity record.
 */
export async function updatePaymentDetails(applicationId, paymentData, actor = null) {
  assertDbReady();

  const errors = validateStep4({ payment: paymentData });
  if (Object.keys(errors).length > 0) {
    throw new ItfcServiceError(Object.values(errors)[0], {
      code: 'itfc/validation-failed',
    });
  }

  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);
  const sanitizedPayment = buildSanitizedPaymentPayload(paymentData, actor);
  const actorSnapshot = getActorSnapshot(actor);

  try {
    const existing = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }
      const docData = normalizeApplicationDoc(appSnap.id, appSnap.data());
      const historyEntry = createHistoryEntry({
        action: ACTIVITY_ACTIONS.PAYMENT_UPDATED,
        fromStatus: docData.status,
        toStatus: docData.status,
        remarks: `Payment status updated to ${sanitizedPayment.paymentStatus} (Fee: LKR ${sanitizedPayment.feeAmount}, Paid: LKR ${sanitizedPayment.paidAmount}).`,
        actor,
      });

      transaction.set(
        appRef,
        {
          payment: sanitizedPayment,
          reviewHistory: [...(docData.reviewHistory || []), historyEntry],
          updatedAt: serverTimestamp(),
          updatedBy: actorSnapshot,
        },
        { merge: true }
      );
      return docData;
    });

    await recordActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      clientName: existing.fullName,
      nic: existing.nic,
      taxpayerCategory: existing.taxpayerCategory,
      action: ACTIVITY_ACTIONS.PAYMENT_UPDATED,
      fromStatus: existing.status,
      toStatus: existing.status,
      summary: `Updated payment for ${existing.referenceNumber}: ${sanitizedPayment.paymentStatus} (Paid LKR ${sanitizedPayment.paidAmount}).`,
      remarks: sanitizedPayment.paymentNotes,
      actor,
    });

    return sanitizedPayment;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to update payment information.');
  }
}

/**
 * Records manual RAMIS submission details entered by authorized staff:
 * Ready for RAMIS Submission -> Submitted to RAMIS
 */
export async function recordRamisSubmission(applicationId, ramisData, actor = null) {
  assertDbReady();

  const errors = validateRamisSubmission(ramisData);
  if (Object.keys(errors).length > 0) {
    throw new ItfcServiceError(Object.values(errors)[0], {
      code: 'itfc/validation-failed',
    });
  }

  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);
  const actorSnapshot = getActorSnapshot(actor);
  const targetStatus = APPLICATION_STATUSES.SUBMITTED_TO_RAMIS;

  try {
    const existing = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }
      const docData = normalizeApplicationDoc(appSnap.id, appSnap.data());
      if (!canTransitionStatus(docData.status, targetStatus)) {
        throw new ItfcServiceError(
          `Cannot record RAMIS submission from status "${docData.status}".`,
          { code: 'itfc/invalid-transition' }
        );
      }

      const ramisRefNo = String(ramisData.ramisReferenceNumber).trim();
      const submissionDate = String(ramisData.submissionDate).trim();
      const submissionNotes = String(ramisData.submissionNotes || '').trim();

      const historyEntry = createHistoryEntry({
        action: ACTIVITY_ACTIONS.RAMIS_SUBMITTED,
        fromStatus: docData.status,
        toStatus: targetStatus,
        remarks: `RAMIS Reference: ${ramisRefNo} (Submitted on ${submissionDate}). ${submissionNotes}`.trim(),
        actor,
      });

      const regKeyId =
        docData.registryKeyId ||
        buildRegistryKeyId(docData.nic, docData.assessmentYear);
      if (regKeyId) {
        transaction.set(
          doc(db, COLLECTIONS.REGISTRY_KEYS, regKeyId),
          {
            status: targetStatus,
            ramisReferenceNumber: ramisRefNo,
            updatedAt: serverTimestamp(),
            updatedBy: actorSnapshot,
          },
          { merge: true }
        );
      }

      transaction.set(
        appRef,
        {
          status: targetStatus,
          ramisTracking: {
            ...docData.ramisTracking,
            ramisReferenceNumber: ramisRefNo,
            submissionDate,
            submissionNotes,
            submittedBy: actorSnapshot,
            submittedAt: serverTimestamp(),
          },
          reviewHistory: [...(docData.reviewHistory || []), historyEntry],
          updatedAt: serverTimestamp(),
          updatedBy: actorSnapshot,
        },
        { merge: true }
      );

      return docData;
    });

    await recordActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      clientName: existing.fullName,
      nic: existing.nic,
      taxpayerCategory: existing.taxpayerCategory,
      action: ACTIVITY_ACTIONS.RAMIS_SUBMITTED,
      fromStatus: existing.status,
      toStatus: targetStatus,
      summary: `Recorded RAMIS submission for ${existing.referenceNumber} (RAMIS Ref: ${String(ramisData.ramisReferenceNumber).trim()}).`,
      remarks: ramisData.submissionNotes || '',
      actor,
    });

    return { status: targetStatus };
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to record RAMIS submission.');
  }
}

/**
 * Records final completion details:
 * Submitted to RAMIS -> Completed
 */
export async function completeApplication(applicationId, completionData, actor = null) {
  assertDbReady();

  const errors = validateCompletion(completionData);
  if (Object.keys(errors).length > 0) {
    throw new ItfcServiceError(Object.values(errors)[0], {
      code: 'itfc/validation-failed',
    });
  }

  const appRef = doc(db, COLLECTIONS.APPLICATIONS, applicationId);
  const actorSnapshot = getActorSnapshot(actor);
  const targetStatus = APPLICATION_STATUSES.COMPLETED;

  try {
    const existing = await runTransaction(db, async (transaction) => {
      const appSnap = await transaction.get(appRef);
      if (!appSnap.exists()) {
        throw new ItfcServiceError('Application not found.', {
          code: 'itfc/not-found',
        });
      }
      const docData = normalizeApplicationDoc(appSnap.id, appSnap.data());
      if (!canTransitionStatus(docData.status, targetStatus)) {
        throw new ItfcServiceError(
          `Cannot mark Completed from status "${docData.status}".`,
          { code: 'itfc/invalid-transition' }
        );
      }

      const completionDate = String(completionData.completionDate).trim();
      const completionDetails = String(completionData.completionDetails).trim();

      const historyEntry = createHistoryEntry({
        action: ACTIVITY_ACTIONS.APPLICATION_COMPLETED,
        fromStatus: docData.status,
        toStatus: targetStatus,
        remarks: `Completed on ${completionDate}: ${completionDetails}`,
        actor,
      });

      const regKeyId =
        docData.registryKeyId ||
        buildRegistryKeyId(docData.nic, docData.assessmentYear);
      if (regKeyId) {
        transaction.set(
          doc(db, COLLECTIONS.REGISTRY_KEYS, regKeyId),
          {
            status: targetStatus,
            completedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedBy: actorSnapshot,
          },
          { merge: true }
        );
      }

      transaction.set(
        appRef,
        {
          status: targetStatus,
          ramisTracking: {
            ...docData.ramisTracking,
            completionDate,
            completionDetails,
            completedBy: actorSnapshot,
            completedAt: serverTimestamp(),
          },
          reviewHistory: [...(docData.reviewHistory || []), historyEntry],
          completedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actorSnapshot,
        },
        { merge: true }
      );

      return docData;
    });

    await recordActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      clientName: existing.fullName,
      nic: existing.nic,
      taxpayerCategory: existing.taxpayerCategory,
      action: ACTIVITY_ACTIONS.APPLICATION_COMPLETED,
      fromStatus: existing.status,
      toStatus: targetStatus,
      summary: `Marked application ${existing.referenceNumber} as Completed.`,
      remarks: completionData.completionDetails,
      actor,
    });

    return { status: targetStatus };
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to mark application Completed.');
  }
}
