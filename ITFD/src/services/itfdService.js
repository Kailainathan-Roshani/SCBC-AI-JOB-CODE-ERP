import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  DOCUMENT_AVAILABILITY,
  ITFD_DOCUMENT_CATEGORIES,
} from '../constants/documents';
import {
  ACTIVITY_ACTION,
  APPLICATION_STATUS,
  IDENTIFICATION_TYPE,
  PAYMENT_STATUS,
} from '../constants/statuses';
import { collections, db, isSharedTesting } from '../firebase';
import { getSafeActorLabel } from '../utils/formatters';
import { calculateFeeTotals, calculateIncomeTotals } from '../utils/formModel';
import {
  buildRegistryKey,
  normalizeNic,
  normalizePassport,
  normalizePvNumber,
  normalizeText,
  normalizeTin,
  toSafeNumber,
} from '../utils/normalizers';
import {
  isValidCalendarDate,
  parseNonNegativeAmount,
  validateDraftForm,
  validateForSubmission,
} from '../utils/validation';
import {
  assertValidTransition,
  canUserDeleteDraft,
  canUserEditApplication,
  canUserPerformAdminReview,
  canUserRecordRamis,
  isDeletableStatus,
  isEditableStatus,
} from '../utils/workflow';
import { DuplicateApplicationError, formatFirebaseError } from './firestoreErrors';
import { deleteStorageObjectSafe } from './storageService';

function ensureDbReady() {
  if (!db) {
    throw new Error(
      'Firebase is not configured. Populate .env.local using .env.example before performing database operations.'
    );
  }
}

function ensureUserReady(user) {
  if (!user?.uid) {
    throw new Error('Authenticated session is required to perform this action.');
  }
  if (!isSharedTesting && (user.isAnonymous || !user.active)) {
    throw new Error(
      'An active SCBC staff or admin account is required in production mode.'
    );
  }
}

function sanitizeDocumentsMap(documents) {
  const sanitized = {};
  for (const cat of ITFD_DOCUMENT_CATEGORIES) {
    const entry = documents?.[cat.key] || {};
    const file = entry.file?.storagePath
      ? {
          fileId: String(entry.file.fileId || ''),
          fileName: String(entry.file.fileName || ''),
          fileSize: toSafeNumber(entry.file.fileSize),
          contentType: String(entry.file.contentType || ''),
          storagePath: String(entry.file.storagePath),
          uploadedAt: String(entry.file.uploadedAt || ''),
          uploadedBy: String(entry.file.uploadedBy || ''),
        }
      : null;

    sanitized[cat.key] = {
      availabilityStatus:
        entry.availabilityStatus || DOCUMENT_AVAILABILITY.PENDING,
      referenceNote: normalizeText(entry.referenceNote),
      file,
    };
  }
  return sanitized;
}

function buildApplicationWritePayload(form, status) {
  const income = calculateIncomeTotals(form);
  const fees = calculateFeeTotals(form);
  const registryInfo = buildRegistryKey(form);

  const identificationType =
    form.identificationType === IDENTIFICATION_TYPE.PASSPORT
      ? IDENTIFICATION_TYPE.PASSPORT
      : IDENTIFICATION_TYPE.NIC;

  const nicNumber =
    identificationType === IDENTIFICATION_TYPE.NIC
      ? normalizeNic(form.nicNumber)
      : '';
  const passportNumber =
    identificationType === IDENTIFICATION_TYPE.PASSPORT
      ? normalizePassport(form.passportNumber)
      : '';

  const directorFullName = normalizeText(form.directorFullName);
  const personalTin = normalizeTin(form.personalTin);
  const companyName = normalizeText(form.companyName);
  const pvRegistrationNumber = normalizePvNumber(form.pvRegistrationNumber);
  const assessmentYear = normalizeText(form.assessmentYear);

  return {
    status,
    directorFullName,
    identificationType,
    nicNumber,
    passportNumber,
    personalTin,
    contactNumber: normalizeText(form.contactNumber),
    residentialAddress: normalizeText(form.residentialAddress),
    companyName,
    pvRegistrationNumber,
    companyAddress: normalizeText(form.companyAddress),
    directorAppointmentDate: normalizeText(form.directorAppointmentDate),
    assessmentYear,
    directorFees: income.directorFees,
    salaryFromCompany: income.salaryFromCompany,
    dividendIncome: income.dividendIncome,
    otherPersonalIncome: income.otherPersonalIncome,
    totalDeclaredIncome: income.totalDeclaredIncome,
    documents: sanitizeDocumentsMap(form.documents),
    governmentFee: fees.governmentFee,
    serviceFee: fees.serviceFee,
    totalFee: fees.totalFee,
    paidAmount: fees.paidAmount,
    balanceDue: fees.balanceDue,
    paymentStatus: form.paymentStatus || PAYMENT_STATUS.UNPAID,
    paymentDate: normalizeText(form.paymentDate),
    receiptNumber: normalizeText(form.receiptNumber),
    registryKey: registryInfo?.key || null,
    searchTokens: [
      directorFullName.toLowerCase(),
      nicNumber.toLowerCase(),
      passportNumber.toLowerCase(),
      personalTin.toLowerCase(),
      companyName.toLowerCase(),
      pvRegistrationNumber.toLowerCase(),
    ].filter(Boolean),
  };
}

function createActivityPayload({
  applicationId,
  referenceNumber,
  ownerUid,
  action,
  previousStatus,
  newStatus,
  user,
  remarks = '',
}) {
  return {
    applicationId,
    referenceNumber,
    ownerUid: ownerUid || user.uid,
    action,
    previousStatus: previousStatus ?? null,
    newStatus: newStatus ?? null,
    actorUid: user.uid,
    actorName: getSafeActorLabel(user),
    actorRole: user.role || 'staff',
    remarks: normalizeText(remarks),
    timestamp: serverTimestamp(),
  };
}

function formatReferenceNumber(yearStr, seq) {
  return `ITFD-${yearStr}-${String(seq).padStart(5, '0')}`;
}

/**
 * Creates a new ITFD application (Draft or direct Pending Verification submission)
 * using a single Firestore transaction for atomic sequence numbering, duplicate
 * registry-key enforcement, and immutable activity logging.
 */
export async function createItfdApplication({
  form,
  targetStatus = APPLICATION_STATUS.DRAFT,
  user,
  isStorageAvailable = false,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (
    targetStatus !== APPLICATION_STATUS.DRAFT &&
    targetStatus !== APPLICATION_STATUS.PENDING_VERIFICATION
  ) {
    throw new Error('New applications can only be saved as Draft or submitted.');
  }

  if (targetStatus === APPLICATION_STATUS.DRAFT) {
    const check = validateDraftForm(form);
    if (!check.isValid) {
      const firstErr = Object.values(check.errors)[0];
      throw new Error(firstErr || 'Invalid draft identification details.');
    }
  } else {
    const check = validateForSubmission(form, { isStorageAvailable });
    if (!check.isValid) {
      const firstErr = Object.values(check.errors)[0];
      throw new Error(firstErr || 'Complete all mandatory fields before submitting.');
    }
  }

  const payload = buildApplicationWritePayload(form, targetStatus);
  const registryInfo = buildRegistryKey(form);
  const yearStr = String(new Date().getFullYear());

  const counterRef = doc(
    db,
    collections.counterCollection,
    collections.counterDocId
  );
  const appRef = doc(collection(db, collections.applications));
  const regRef = registryInfo
    ? doc(db, collections.registryKeys, registryInfo.key)
    : null;

  try {
    const result = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const regSnap = regRef ? await tx.get(regRef) : null;

      if (regSnap && regSnap.exists()) {
        const existingReg = regSnap.data();
        throw new DuplicateApplicationError(
          existingReg.referenceNumber || 'Existing Record',
          existingReg.applicationId || ''
        );
      }

      const existingCounter = counterSnap.exists() ? counterSnap.data() : {};
      const yearsMap = { ...(existingCounter.years || {}) };
      const currentSeq = Number(yearsMap[yearStr] || 0);
      const nextSeq = currentSeq + 1;
      yearsMap[yearStr] = nextSeq;

      const referenceNumber = formatReferenceNumber(yearStr, nextSeq);

      tx.set(
        counterRef,
        {
          currentYear: Number(yearStr),
          lastSeq: nextSeq,
          years: yearsMap,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (regRef && registryInfo) {
        tx.set(regRef, {
          key: registryInfo.key,
          applicationId: appRef.id,
          referenceNumber,
          idType: registryInfo.idType,
          normalizedId: registryInfo.normalizedId,
          normalizedPv: registryInfo.normalizedPv,
          normalizedYear: registryInfo.normalizedYear,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const nowFields = {
        ...payload,
        referenceNumber,
        createdBy: user.uid,
        createdByName: getSafeActorLabel(user),
        createdAt: serverTimestamp(),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
        submittedAt:
          targetStatus === APPLICATION_STATUS.PENDING_VERIFICATION
            ? serverTimestamp()
            : null,
        submittedBy:
          targetStatus === APPLICATION_STATUS.PENDING_VERIFICATION
            ? user.uid
            : null,
        submittedByName:
          targetStatus === APPLICATION_STATUS.PENDING_VERIFICATION
            ? getSafeActorLabel(user)
            : null,
        isDemoRecord: isSharedTesting,
      };

      tx.set(appRef, nowFields);

      // Immutable creation activity record
      const createdActivityRef = doc(collection(db, collections.activity));
      tx.set(
        createdActivityRef,
        createActivityPayload({
          applicationId: appRef.id,
          referenceNumber,
          ownerUid: user.uid,
          action: ACTIVITY_ACTION.APPLICATION_CREATED,
          previousStatus: null,
          newStatus: APPLICATION_STATUS.DRAFT,
          user,
          remarks: 'ITFD application record initialized.',
        })
      );

      const secondActivityRef = doc(collection(db, collections.activity));
      if (targetStatus === APPLICATION_STATUS.PENDING_VERIFICATION) {
        tx.set(
          secondActivityRef,
          createActivityPayload({
            applicationId: appRef.id,
            referenceNumber,
            ownerUid: user.uid,
            action: ACTIVITY_ACTION.APPLICATION_SUBMITTED,
            previousStatus: APPLICATION_STATUS.DRAFT,
            newStatus: APPLICATION_STATUS.PENDING_VERIFICATION,
            user,
            remarks: 'Submitted directly for verification.',
          })
        );
      } else {
        tx.set(
          secondActivityRef,
          createActivityPayload({
            applicationId: appRef.id,
            referenceNumber,
            ownerUid: user.uid,
            action: ACTIVITY_ACTION.DRAFT_SAVED,
            previousStatus: APPLICATION_STATUS.DRAFT,
            newStatus: APPLICATION_STATUS.DRAFT,
            user,
            remarks: 'Draft saved to Firestore.',
          })
        );
      }

      return { id: appRef.id, referenceNumber };
    });

    return result;
  } catch (err) {
    if (err instanceof DuplicateApplicationError) throw err;
    throw new Error(formatFirebaseError(err, 'Failed to save application.'));
  }
}

/**
 * Updates an eligible existing application (Draft or Correction Required),
 * optionally transitioning Draft -> Pending Verification or Correction Required -> Pending Verification.
 */
export async function updateItfdApplication({
  applicationId,
  form,
  targetStatus,
  user,
  isStorageAvailable = false,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (!applicationId) {
    throw new Error('Application ID is required.');
  }

  const isSubmitting =
    targetStatus === APPLICATION_STATUS.PENDING_VERIFICATION;

  if (isSubmitting) {
    const check = validateForSubmission(form, { isStorageAvailable });
    if (!check.isValid) {
      const firstErr = Object.values(check.errors)[0];
      throw new Error(
        firstErr || 'Complete all mandatory fields before submitting.'
      );
    }
  } else {
    const check = validateDraftForm(form);
    if (!check.isValid) {
      const firstErr = Object.values(check.errors)[0];
      throw new Error(firstErr || 'Invalid application fields.');
    }
  }

  const appRef = doc(db, collections.applications, applicationId);
  const newRegistryInfo = buildRegistryKey(form);

  try {
    const result = await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application record not found.');
      }

      const existing = appSnap.data();
      if (!isEditableStatus(existing.status)) {
        throw new Error(
          `Applications in "${existing.status}" status cannot be edited through the form.`
        );
      }

      if (!canUserEditApplication(existing, user, isSharedTesting)) {
        throw new Error('You are not authorized to edit this application.');
      }

      const nextStatus = targetStatus || existing.status;
      if (nextStatus !== existing.status) {
        assertValidTransition(existing.status, nextStatus);
      }

      const oldKey = existing.registryKey || null;
      const newKey = newRegistryInfo?.key || null;

      let newRegSnap = null;
      const newRegRef = newKey
        ? doc(db, collections.registryKeys, newKey)
        : null;
      const oldRegRef = oldKey
        ? doc(db, collections.registryKeys, oldKey)
        : null;

      if (newRegRef && newKey !== oldKey) {
        newRegSnap = await tx.get(newRegRef);
        if (
          newRegSnap.exists() &&
          newRegSnap.data().applicationId !== applicationId
        ) {
          const dup = newRegSnap.data();
          throw new DuplicateApplicationError(
            dup.referenceNumber || 'Existing Record',
            dup.applicationId || ''
          );
        }
      }

      if (oldRegRef && oldKey !== newKey) {
        tx.delete(oldRegRef);
      }

      if (newRegRef && newRegistryInfo && newKey !== oldKey) {
        tx.set(newRegRef, {
          key: newRegistryInfo.key,
          applicationId,
          referenceNumber: existing.referenceNumber,
          idType: newRegistryInfo.idType,
          normalizedId: newRegistryInfo.normalizedId,
          normalizedPv: newRegistryInfo.normalizedPv,
          normalizedYear: newRegistryInfo.normalizedYear,
          createdBy: existing.createdBy || user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const payload = buildApplicationWritePayload(form, nextStatus);
      const updateDocData = {
        ...payload,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      };

      if (isSubmitting) {
        updateDocData.submittedAt = serverTimestamp();
        updateDocData.submittedBy = user.uid;
        updateDocData.submittedByName = getSafeActorLabel(user);
      }

      tx.update(appRef, updateDocData);

      let action = ACTIVITY_ACTION.DRAFT_UPDATED;
      let remarks = 'Saved updated details.';
      if (
        existing.status === APPLICATION_STATUS.DRAFT &&
        nextStatus === APPLICATION_STATUS.PENDING_VERIFICATION
      ) {
        action = ACTIVITY_ACTION.APPLICATION_SUBMITTED;
        remarks = 'Draft submitted for Admin review & verification.';
      } else if (
        existing.status === APPLICATION_STATUS.CORRECTION_REQUIRED &&
        nextStatus === APPLICATION_STATUS.PENDING_VERIFICATION
      ) {
        action = ACTIVITY_ACTION.APPLICATION_RESUBMITTED;
        remarks = 'Corrected application resubmitted for verification.';
      } else if (existing.status === APPLICATION_STATUS.CORRECTION_REQUIRED) {
        remarks = 'Saved edits while in Correction Required status.';
      }

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action,
          previousStatus: existing.status,
          newStatus: nextStatus,
          user,
          remarks,
        })
      );

      return { id: applicationId, referenceNumber: existing.referenceNumber };
    });

    return result;
  } catch (err) {
    if (err instanceof DuplicateApplicationError) throw err;
    throw new Error(formatFirebaseError(err, 'Failed to update application.'));
  }
}

/**
 * Deletes an eligible Draft application, releases its duplicate registry key,
 * writes an immutable Draft Deleted activity entry, and cleans up Storage files.
 */
export async function deleteDraftApplication({ applicationId, user }) {
  ensureDbReady();
  ensureUserReady(user);

  const appRef = doc(db, collections.applications, applicationId);
  let storagePathsToDelete = [];

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }

      const existing = appSnap.data();
      if (!isDeletableStatus(existing.status)) {
        throw new Error('Only Draft applications may be deleted.');
      }
      if (!canUserDeleteDraft(existing, user, isSharedTesting)) {
        throw new Error('You are not authorized to delete this draft.');
      }

      storagePathsToDelete = Object.values(existing.documents || {})
        .map((d) => d?.file?.storagePath)
        .filter(Boolean);

      if (existing.registryKey) {
        const regRef = doc(db, collections.registryKeys, existing.registryKey);
        tx.delete(regRef);
      }

      tx.delete(appRef);

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.DRAFT_DELETED,
          previousStatus: APPLICATION_STATUS.DRAFT,
          newStatus: null,
          user,
          remarks: 'Draft application deleted and registry key released.',
        })
      );
    });

    await Promise.all(
      storagePathsToDelete.map((path) => deleteStorageObjectSafe(path))
    );
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Failed to delete draft.'));
  }
}

/**
 * Admin Review: Approve (Pending Verification -> Ready for RAMIS Submission)
 */
export async function approveItfdApplication({
  applicationId,
  verificationChecks,
  adminRemarks = '',
  user,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (!canUserPerformAdminReview(user, isSharedTesting)) {
    throw new Error(
      'Admin authorization is required to approve ITFD applications.'
    );
  }

  if (
    !verificationChecks?.clientVerified ||
    !verificationChecks?.companyVerified ||
    !verificationChecks?.documentsVerified
  ) {
    throw new Error(
      'All three verification checks (Client, Company, and Documents) must be confirmed before approval.'
    );
  }

  const appRef = doc(db, collections.applications, applicationId);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();
      assertValidTransition(existing.status, APPLICATION_STATUS.READY_FOR_RAMIS);

      tx.update(appRef, {
        status: APPLICATION_STATUS.READY_FOR_RAMIS,
        review: {
          clientVerified: true,
          companyVerified: true,
          documentsVerified: true,
          adminRemarks: normalizeText(adminRemarks),
          correctionRemarks: '',
          reviewedBy: user.uid,
          reviewedByName: getSafeActorLabel(user),
          reviewedAt: serverTimestamp(),
        },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.APPLICATION_APPROVED,
          previousStatus: existing.status,
          newStatus: APPLICATION_STATUS.READY_FOR_RAMIS,
          user,
          remarks:
            normalizeText(adminRemarks) ||
            'Verified and approved for RAMIS submission.',
        })
      );
    });
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Failed to approve application.'));
  }
}

/**
 * Admin Review: Return for Correction (Pending Verification -> Correction Required)
 */
export async function returnItfdForCorrection({
  applicationId,
  verificationChecks = {},
  correctionRemarks,
  user,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (!canUserPerformAdminReview(user, isSharedTesting)) {
    throw new Error(
      'Admin authorization is required to return applications for correction.'
    );
  }

  const cleanRemarks = normalizeText(correctionRemarks);
  if (!cleanRemarks) {
    throw new Error(
      'Correction remarks are required when returning an application.'
    );
  }

  const appRef = doc(db, collections.applications, applicationId);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();
      assertValidTransition(
        existing.status,
        APPLICATION_STATUS.CORRECTION_REQUIRED
      );

      tx.update(appRef, {
        status: APPLICATION_STATUS.CORRECTION_REQUIRED,
        review: {
          clientVerified: Boolean(verificationChecks.clientVerified),
          companyVerified: Boolean(verificationChecks.companyVerified),
          documentsVerified: Boolean(verificationChecks.documentsVerified),
          adminRemarks: cleanRemarks,
          correctionRemarks: cleanRemarks,
          reviewedBy: user.uid,
          reviewedByName: getSafeActorLabel(user),
          reviewedAt: serverTimestamp(),
        },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.CORRECTION_REQUESTED,
          previousStatus: existing.status,
          newStatus: APPLICATION_STATUS.CORRECTION_REQUIRED,
          user,
          remarks: cleanRemarks,
        })
      );
    });
  } catch (err) {
    throw new Error(
      formatFirebaseError(err, 'Failed to return application for correction.')
    );
  }
}

/**
 * Manual RAMIS Submission Tracking (Ready for RAMIS Submission -> Submitted to RAMIS)
 */
export async function recordRamisSubmission({
  applicationId,
  ramisReferenceNumber,
  ramisSubmissionDate,
  submissionNotes = '',
  user,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (!canUserRecordRamis(user, isSharedTesting)) {
    throw new Error('You are not authorized to record RAMIS submissions.');
  }

  const cleanRef = normalizeText(ramisReferenceNumber);
  if (!cleanRef) {
    throw new Error('RAMIS Reference Number is required.');
  }
  if (!isValidCalendarDate(ramisSubmissionDate, { allowFuture: false })) {
    throw new Error(
      'RAMIS Submission Date must be a valid past or current date.'
    );
  }

  const appRef = doc(db, collections.applications, applicationId);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();
      assertValidTransition(
        existing.status,
        APPLICATION_STATUS.SUBMITTED_TO_RAMIS
      );

      tx.update(appRef, {
        status: APPLICATION_STATUS.SUBMITTED_TO_RAMIS,
        ramisTracking: {
          ...(existing.ramisTracking || {}),
          ramisReferenceNumber: cleanRef,
          ramisSubmissionDate: normalizeText(ramisSubmissionDate),
          submissionNotes: normalizeText(submissionNotes),
          submittedBy: user.uid,
          submittedByName: getSafeActorLabel(user),
          submittedAt: serverTimestamp(),
        },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.RAMIS_SUBMISSION_RECORDED,
          previousStatus: existing.status,
          newStatus: APPLICATION_STATUS.SUBMITTED_TO_RAMIS,
          user,
          remarks: `RAMIS Ref: ${cleanRef}${
            normalizeText(submissionNotes)
              ? ` — ${normalizeText(submissionNotes)}`
              : ''
          }`,
        })
      );
    });
  } catch (err) {
    throw new Error(
      formatFirebaseError(err, 'Failed to record RAMIS submission.')
    );
  }
}

/**
 * Manual RAMIS Completion Tracking (Submitted to RAMIS -> Completed)
 */
export async function recordRamisCompletion({
  applicationId,
  completionDate,
  completionRemarks,
  user,
}) {
  ensureDbReady();
  ensureUserReady(user);

  if (!canUserRecordRamis(user, isSharedTesting)) {
    throw new Error('You are not authorized to complete applications.');
  }

  if (!isValidCalendarDate(completionDate, { allowFuture: false })) {
    throw new Error('Completion Date must be a valid past or current date.');
  }

  const cleanRemarks = normalizeText(completionRemarks);
  if (!cleanRemarks) {
    throw new Error('Completion Remarks are required.');
  }

  const appRef = doc(db, collections.applications, applicationId);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();
      assertValidTransition(existing.status, APPLICATION_STATUS.COMPLETED);

      const subDate = existing.ramisTracking?.ramisSubmissionDate;
      if (subDate && completionDate < subDate) {
        throw new Error(
          `Completion Date (${completionDate}) cannot precede RAMIS Submission Date (${subDate}).`
        );
      }

      tx.update(appRef, {
        status: APPLICATION_STATUS.COMPLETED,
        ramisTracking: {
          ...(existing.ramisTracking || {}),
          completionDate: normalizeText(completionDate),
          completionRemarks: cleanRemarks,
          completedBy: user.uid,
          completedByName: getSafeActorLabel(user),
          completedAt: serverTimestamp(),
        },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.APPLICATION_COMPLETED,
          previousStatus: existing.status,
          newStatus: APPLICATION_STATUS.COMPLETED,
          user,
          remarks: cleanRemarks,
        })
      );
    });
  } catch (err) {
    throw new Error(
      formatFirebaseError(err, 'Failed to record application completion.')
    );
  }
}

/**
 * Updates fee & payment details on an existing application and logs Payment Updated.
 */
export async function updateApplicationPayment({
  applicationId,
  paymentData,
  user,
}) {
  ensureDbReady();
  ensureUserReady(user);

  const gov = parseNonNegativeAmount(paymentData.governmentFee);
  const svc = parseNonNegativeAmount(paymentData.serviceFee);
  const paid = parseNonNegativeAmount(paymentData.paidAmount);

  if (!gov.valid || !svc.valid || !paid.valid) {
    throw new Error('Fee and payment amounts must be valid non-negative numbers.');
  }

  const totalFee = gov.value + svc.value;
  if (paid.value > totalFee) {
    throw new Error('Paid Amount cannot exceed Total Fee.');
  }

  const status = paymentData.paymentStatus || PAYMENT_STATUS.UNPAID;
  const paymentDate = normalizeText(paymentData.paymentDate);
  const receiptNumber = normalizeText(paymentData.receiptNumber);

  if (status === PAYMENT_STATUS.UNPAID && paid.value > 0) {
    throw new Error('Unpaid status requires Paid Amount to be 0.');
  }
  if (status === PAYMENT_STATUS.PARTIAL) {
    if (totalFee <= 0 || paid.value <= 0 || paid.value >= totalFee) {
      throw new Error(
        'Partial payment requires Paid Amount > 0 and less than Total Fee.'
      );
    }
    if (!isValidCalendarDate(paymentDate, { allowFuture: false })) {
      throw new Error('Valid non-future Payment Date is required.');
    }
    if (!receiptNumber) {
      throw new Error('Receipt Number is required.');
    }
  }
  if (status === PAYMENT_STATUS.PAID) {
    if (totalFee <= 0 || Math.abs(paid.value - totalFee) > 0.001) {
      throw new Error('Paid status requires Total Fee > 0 and Paid Amount equal to Total Fee.');
    }
    if (!isValidCalendarDate(paymentDate, { allowFuture: false })) {
      throw new Error('Valid non-future Payment Date is required.');
    }
    if (!receiptNumber) {
      throw new Error('Receipt Number is required.');
    }
  }

  const appRef = doc(db, collections.applications, applicationId);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();

      tx.update(appRef, {
        governmentFee: gov.value,
        serviceFee: svc.value,
        totalFee,
        paidAmount: paid.value,
        balanceDue: Math.max(0, totalFee - paid.value),
        paymentStatus: status,
        paymentDate,
        receiptNumber,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.PAYMENT_UPDATED,
          previousStatus: existing.status,
          newStatus: existing.status,
          user,
          remarks: `Payment set to ${status} (Paid LKR ${paid.value.toFixed(
            2
          )} / Total LKR ${totalFee.toFixed(2)}).`,
        })
      );
    });
  } catch (err) {
    throw new Error(formatFirebaseError(err, 'Failed to update payment.'));
  }
}

/**
 * Updates supporting documents metadata/checklist on an existing application
 * and writes a Document Checklist Updated activity entry.
 */
export async function updateApplicationDocuments({
  applicationId,
  documents,
  user,
  remarks = 'Supporting documents checklist/files updated.',
}) {
  ensureDbReady();
  ensureUserReady(user);

  const appRef = doc(db, collections.applications, applicationId);
  const sanitizedDocs = sanitizeDocumentsMap(documents);

  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('Application not found.');
      }
      const existing = appSnap.data();

      tx.update(appRef, {
        documents: sanitizedDocs,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      const activityRef = doc(collection(db, collections.activity));
      tx.set(
        activityRef,
        createActivityPayload({
          applicationId,
          referenceNumber: existing.referenceNumber,
          ownerUid: existing.createdBy || user.uid,
          action: ACTIVITY_ACTION.DOCUMENT_CHECKLIST_UPDATED,
          previousStatus: existing.status,
          newStatus: existing.status,
          user,
          remarks,
        })
      );
    });
  } catch (err) {
    throw new Error(
      formatFirebaseError(err, 'Failed to update supporting documents.')
    );
  }
}

/**
 * Real-time subscription to ITFD applications list.
 */
export function subscribeToApplications({ user, onData, onError }) {
  if (!db || !user?.uid) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, collections.applications);
  const canQueryAll = isSharedTesting || user.role === 'admin';

  const q = canQueryAll
    ? query(colRef, orderBy('updatedAt', 'desc'))
    : query(
        colRef,
        where('createdBy', '==', user.uid),
        orderBy('updatedAt', 'desc')
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      onData(items);
    },
    (err) => {
      onError(
        new Error(formatFirebaseError(err, 'Failed to load ITFD applications.'))
      );
    }
  );
}

/**
 * Real-time subscription to a single ITFD application document.
 */
export function subscribeToApplication({ applicationId, onData, onError }) {
  if (!db || !applicationId) {
    onData(null);
    return () => {};
  }

  const docRef = doc(db, collections.applications, applicationId);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...snap.data() });
    },
    (err) => {
      onError(
        new Error(
          formatFirebaseError(err, 'Failed to load ITFD application details.')
        )
      );
    }
  );
}

/**
 * Real-time subscription to ITFD activity history.
 */
export function subscribeToActivity({
  user,
  applicationId = null,
  maxItems = 250,
  onData,
  onError,
}) {
  if (!db || !user?.uid) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, collections.activity);
  const canQueryAll = isSharedTesting || user.role === 'admin';

  let q;
  if (applicationId) {
    q = canQueryAll
      ? query(
          colRef,
          where('applicationId', '==', applicationId),
          orderBy('timestamp', 'desc'),
          limit(maxItems)
        )
      : query(
          colRef,
          where('ownerUid', '==', user.uid),
          where('applicationId', '==', applicationId),
          orderBy('timestamp', 'desc'),
          limit(maxItems)
        );
  } else {
    q = canQueryAll
      ? query(colRef, orderBy('timestamp', 'desc'), limit(maxItems))
      : query(
          colRef,
          where('ownerUid', '==', user.uid),
          orderBy('timestamp', 'desc'),
          limit(maxItems)
        );
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      onData(items);
    },
    (err) => {
      onError(
        new Error(
          formatFirebaseError(err, 'Failed to load ITFD activity history.')
        )
      );
    }
  );
}
