import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  COLLECTIONS,
  db,
  isFirebaseConfigured,
  requireFirestore,
} from '../firebase.js';
import { ITFB_STATUS } from '../constants/statuses.js';
import {
  assertValidTransition,
  isDeletableStatus,
  isEditableStatus,
  isPaymentEditableStatus,
} from '../constants/workflow.js';
import {
  normalizeApplication,
  sortByMostRecent,
} from '../utils/normalize.js';
import {
  normalizeDsRegNo,
  normalizeNic,
  validateForDraft,
  validateForSubmission,
  validatePayment,
} from '../utils/validators.js';
import { buildActorSnapshot } from '../utils/formatters.js';
import { allocateReferenceInTransaction } from './counterService.js';
import {
  assertDsRegistryKeyAvailableInTx,
  getDsRegistryKeyId,
  getRegistryKeysByApplicationId,
  writeDsRegistryKeyInTx,
} from './registryKeyService.js';
import { recordApplicationAudit } from './activityService.js';

function buildApplicationPayload(formData, actorUser) {
  const checklist = formData.documentChecklist || {};
  const payment = formData.payment || {};
  const applicable = Boolean(payment.applicable);

  return {
    ownerFullName: String(formData.ownerFullName || '').trim(),
    ownerNic: normalizeNic(formData.ownerNic),
    ownerNicDetails: String(formData.ownerNicDetails || '').trim(),
    ownerPhone: String(formData.ownerPhone || '').trim(),
    ownerEmail: String(formData.ownerEmail || '').trim(),
    ownerAddress: String(formData.ownerAddress || '').trim(),

    businessName: String(formData.businessName || '').trim(),
    businessCategory: String(formData.businessCategory || '').trim(),
    dsRegistrationNumber: normalizeDsRegNo(formData.dsRegistrationNumber),
    dsDivision: String(formData.dsDivision || '').trim(),
    businessAddress: String(formData.businessAddress || '').trim(),
    commencementDate: String(formData.commencementDate || '').trim(),
    businessNature: String(formData.businessNature || '').trim(),
    businessContact: String(formData.businessContact || '').trim(),
    businessEmail: String(formData.businessEmail || '').trim(),

    documentChecklist: {
      ownerNicCopy: {
        provided: Boolean(checklist.ownerNicCopy?.provided),
        documentReference: String(checklist.ownerNicCopy?.documentReference || '').trim(),
        remarks: String(checklist.ownerNicCopy?.remarks || '').trim(),
        adminVerified: Boolean(checklist.ownerNicCopy?.adminVerified),
        attachmentStatus: 'disabled_in_this_version',
      },
      dsRegistrationCertificate: {
        provided: Boolean(checklist.dsRegistrationCertificate?.provided),
        documentReference: String(
          checklist.dsRegistrationCertificate?.documentReference || ''
        ).trim(),
        remarks: String(checklist.dsRegistrationCertificate?.remarks || '').trim(),
        adminVerified: Boolean(checklist.dsRegistrationCertificate?.adminVerified),
        attachmentStatus: 'disabled_in_this_version',
      },
    },
    supportingNotes: String(formData.supportingNotes || '').trim(),

    payment: {
      applicable,
      status: applicable ? payment.status || 'Pending' : 'Not Required',
      amount:
        applicable && payment.amount !== '' && payment.amount !== null
          ? Number(payment.amount)
          : '',
      receiptNumber: applicable ? String(payment.receiptNumber || '').trim() : '',
      paymentDate: applicable ? String(payment.paymentDate || '').trim() : '',
      paymentMethod: applicable ? String(payment.paymentMethod || '').trim() : '',
      remarks: String(payment.remarks || '').trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: buildActorSnapshot(actorUser),
    },
  };
}

function assertNoValidationErrors(errors) {
  const keys = Object.keys(errors);
  if (keys.length > 0) {
    const err = new Error(errors[keys[0]]);
    err.code = 'itfb/validation-error';
    err.validationErrors = errors;
    throw err;
  }
}

/**
 * Live listener over `itfb_applications`, sorting client-side so existing documents
 * without matching timestamp fields are never silently filtered out.
 */
export function subscribeApplications(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  return onSnapshot(
    collection(db, COLLECTIONS.APPLICATIONS),
    (snapshot) => {
      const normalized = snapshot.docs.map((docSnap) => normalizeApplication(docSnap));
      onData(sortByMostRecent(normalized, 'updatedAt'));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeApplicationById(id, onData, onError) {
  if (!isFirebaseConfigured || !db || !id) {
    return () => {};
  }

  return onSnapshot(
    doc(db, COLLECTIONS.APPLICATIONS, id),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData(normalizeApplication(docSnap));
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function getApplicationById(id) {
  const firestore = requireFirestore();
  const snap = await getDoc(doc(firestore, COLLECTIONS.APPLICATIONS, id));
  if (!snap.exists()) return null;
  return normalizeApplication(snap);
}

/**
 * Creates a brand-new Draft application, allocates its atomic `ITFB-YYYY-NNNN` reference number,
 * reserves the DS registry key (when present), and records audit history.
 */
export async function createDraftApplication(formData, actorUser = null) {
  const firestore = requireFirestore();
  assertNoValidationErrors(validateForDraft(formData));

  const payload = buildApplicationPayload(formData, actorUser);
  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(collection(firestore, COLLECTIONS.APPLICATIONS));

  const result = await runTransaction(firestore, async (tx) => {
    const keyRef = payload.dsRegistrationNumber
      ? await assertDsRegistryKeyAvailableInTx(
          tx,
          firestore,
          payload.dsRegistrationNumber,
          appRef.id
        )
      : null;

    const existingKeySnap = keyRef ? await tx.get(keyRef) : null;
    const allocation = await allocateReferenceInTransaction(tx, firestore);

    tx.set(appRef, {
      ...payload,
      referenceNumber: allocation.referenceNumber,
      status: ITFB_STATUS.DRAFT,
      correctionRemarks: '',
      resubmissionNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: actor,
      updatedBy: actor,
    });

    if (keyRef) {
      writeDsRegistryKeyInTx(
        tx,
        keyRef,
        {
          dsRegistrationNumber: payload.dsRegistrationNumber,
          ownerNic: payload.ownerNic,
          businessName: payload.businessName,
          applicationId: appRef.id,
          referenceNumber: allocation.referenceNumber,
          status: ITFB_STATUS.DRAFT,
        },
        !existingKeySnap?.exists()
      );
    }

    return {
      id: appRef.id,
      referenceNumber: allocation.referenceNumber,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: result.id,
    referenceNumber: result.referenceNumber,
    action: 'DRAFT_CREATED',
    summary: `Created Draft application ${result.referenceNumber}`,
    fromStatus: null,
    toStatus: ITFB_STATUS.DRAFT,
    actor,
  });

  return { ...result, audit };
}

/**
 * Saves updates to an existing Draft or Correction Required application without changing status.
 */
export async function saveDraftApplication(id, formData, actorUser = null) {
  const firestore = requireFirestore();
  assertNoValidationErrors(validateForDraft(formData));

  const payload = buildApplicationPayload(formData, actorUser);
  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);

  const existingKeys = await getRegistryKeysByApplicationId(id);

  const result = await runTransaction(firestore, async (tx) => {
    const appSnap = await tx.get(appRef);
    if (!appSnap.exists()) {
      throw new Error('Application record was not found.');
    }

    const current = normalizeApplication(appSnap);
    if (!isEditableStatus(current.status)) {
      throw new Error(
        `Applications in "${current.status}" status cannot be edited as a draft.`
      );
    }

    const newKeyId = payload.dsRegistrationNumber
      ? getDsRegistryKeyId(payload.dsRegistrationNumber)
      : '';

    const keyRef = newKeyId
      ? await assertDsRegistryKeyAvailableInTx(
          tx,
          firestore,
          payload.dsRegistrationNumber,
          id
        )
      : null;
    const keySnap = keyRef ? await tx.get(keyRef) : null;

    tx.update(appRef, {
      ...payload,
      updatedAt: serverTimestamp(),
      updatedBy: actor,
    });

    // Release obsolete DS registry keys previously owned by this application
    existingKeys.forEach((oldKey) => {
      if (oldKey.id !== newKeyId) {
        tx.delete(oldKey.ref);
      }
    });

    if (keyRef) {
      writeDsRegistryKeyInTx(
        tx,
        keyRef,
        {
          dsRegistrationNumber: payload.dsRegistrationNumber,
          ownerNic: payload.ownerNic,
          businessName: payload.businessName,
          applicationId: id,
          referenceNumber: current.referenceNumber,
          status: current.status,
        },
        !keySnap?.exists()
      );
    }

    return {
      id,
      referenceNumber: current.referenceNumber,
      status: current.status,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: result.id,
    referenceNumber: result.referenceNumber,
    action:
      result.status === ITFB_STATUS.CORRECTION_REQUIRED
        ? 'CORRECTION_DRAFT_SAVED'
        : 'DRAFT_SAVED',
    summary: `Saved edits to ${result.referenceNumber} (${result.status})`,
    fromStatus: result.status,
    toStatus: result.status,
    actor,
  });

  return { ...result, audit };
}

/**
 * Submits a new application OR transitions Draft / Correction Required -> Pending Verification.
 */
export async function submitApplication(idOrNull, formData, actorUser = null) {
  const firestore = requireFirestore();
  assertNoValidationErrors(validateForSubmission(formData));

  const payload = buildApplicationPayload(formData, actorUser);
  const actor = buildActorSnapshot(actorUser);
  const targetRef = idOrNull
    ? doc(firestore, COLLECTIONS.APPLICATIONS, idOrNull)
    : doc(collection(firestore, COLLECTIONS.APPLICATIONS));

  const existingKeys = idOrNull
    ? await getRegistryKeysByApplicationId(idOrNull)
    : [];

  const result = await runTransaction(firestore, async (tx) => {
    let previousStatus = null;
    let referenceNumber = null;

    if (idOrNull) {
      const snap = await tx.get(targetRef);
      if (!snap.exists()) {
        throw new Error('Application record was not found.');
      }
      const existing = normalizeApplication(snap);
      previousStatus = existing.status;
      referenceNumber = existing.referenceNumber;
      assertValidTransition(existing.status, ITFB_STATUS.PENDING_VERIFICATION);
    } else {
      const allocation = await allocateReferenceInTransaction(tx, firestore);
      referenceNumber = allocation.referenceNumber;
    }

    const newKeyId = getDsRegistryKeyId(payload.dsRegistrationNumber);
    const keyRef = await assertDsRegistryKeyAvailableInTx(
      tx,
      firestore,
      payload.dsRegistrationNumber,
      targetRef.id
    );
    const keySnap = keyRef ? await tx.get(keyRef) : null;

    const isResubmission = previousStatus === ITFB_STATUS.CORRECTION_REQUIRED;
    const resubmissionNotes = String(formData.resubmissionNotes || '').trim();

    const statusFields = {
      status: ITFB_STATUS.PENDING_VERIFICATION,
      updatedAt: serverTimestamp(),
      updatedBy: actor,
      ...(isResubmission
        ? {
            resubmittedAt: serverTimestamp(),
            resubmissionNotes,
          }
        : {
            submittedAt: serverTimestamp(),
          }),
    };

    if (idOrNull) {
      tx.update(targetRef, {
        ...payload,
        ...statusFields,
      });
    } else {
      tx.set(targetRef, {
        ...payload,
        ...statusFields,
        referenceNumber,
        correctionRemarks: '',
        resubmissionNotes: '',
        createdAt: serverTimestamp(),
        createdBy: actor,
      });
    }

    existingKeys.forEach((oldKey) => {
      if (oldKey.id !== newKeyId) {
        tx.delete(oldKey.ref);
      }
    });

    if (keyRef) {
      writeDsRegistryKeyInTx(
        tx,
        keyRef,
        {
          dsRegistrationNumber: payload.dsRegistrationNumber,
          ownerNic: payload.ownerNic,
          businessName: payload.businessName,
          applicationId: targetRef.id,
          referenceNumber,
          status: ITFB_STATUS.PENDING_VERIFICATION,
        },
        !keySnap?.exists()
      );
    }

    return {
      id: targetRef.id,
      referenceNumber,
      previousStatus,
      isResubmission,
      resubmissionNotes,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: result.id,
    referenceNumber: result.referenceNumber,
    action: result.isResubmission ? 'APPLICATION_RESUBMITTED' : 'APPLICATION_SUBMITTED',
    summary: result.isResubmission
      ? `Resubmitted ${result.referenceNumber} for verification`
      : `Submitted ${result.referenceNumber} for verification`,
    fromStatus: result.previousStatus,
    toStatus: ITFB_STATUS.PENDING_VERIFICATION,
    remarks: result.resubmissionNotes,
    actor,
  });

  return { ...result, audit };
}

/**
 * Deletes an eligible Draft application and cleans up its DS registry key.
 * Records an immutable deletion entry in `itfb_activity`.
 */
export async function deleteDraftApplication(id, actorUser = null) {
  const firestore = requireFirestore();
  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);
  const snap = await getDoc(appRef);

  if (!snap.exists()) {
    throw new Error('Application record does not exist.');
  }

  const current = normalizeApplication(snap);
  if (!isDeletableStatus(current.status)) {
    throw new Error(
      `Only Draft applications can be deleted. Current status is "${current.status}".`
    );
  }

  const keys = await getRegistryKeysByApplicationId(id);
  for (const key of keys) {
    await deleteDoc(key.ref);
  }

  await deleteDoc(appRef);

  // Skip subcollection write because parent application document was deleted
  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: current.referenceNumber,
    action: 'DRAFT_DELETED',
    summary: `Deleted Draft application ${current.referenceNumber}`,
    fromStatus: ITFB_STATUS.DRAFT,
    toStatus: null,
    actor,
    skipHistorySubcollection: true,
  });

  return { id, referenceNumber: current.referenceNumber, audit };
}

/**
 * Updates payment metadata on an application when allowed.
 */
export async function updateApplicationPayment(id, paymentData, actorUser = null) {
  const firestore = requireFirestore();
  assertNoValidationErrors(validatePayment(paymentData));

  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);
  const snap = await getDoc(appRef);

  if (!snap.exists()) {
    throw new Error('Application record was not found.');
  }

  const current = normalizeApplication(snap);
  if (!isPaymentEditableStatus(current.status)) {
    throw new Error('Payment information cannot be modified after completion.');
  }

  const applicable = Boolean(paymentData.applicable);
  const normalizedPayment = {
    applicable,
    status: applicable ? paymentData.status || 'Pending' : 'Not Required',
    amount:
      applicable && paymentData.amount !== '' && paymentData.amount !== null
        ? Number(paymentData.amount)
        : '',
    receiptNumber: applicable ? String(paymentData.receiptNumber || '').trim() : '',
    paymentDate: applicable ? String(paymentData.paymentDate || '').trim() : '',
    paymentMethod: applicable ? String(paymentData.paymentMethod || '').trim() : '',
    remarks: String(paymentData.remarks || '').trim(),
    updatedAt: new Date().toISOString(),
    updatedBy: actor,
  };

  await updateDoc(appRef, {
    payment: normalizedPayment,
    updatedAt: serverTimestamp(),
    updatedBy: actor,
  });

  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: current.referenceNumber,
    action: 'PAYMENT_UPDATED',
    summary: `Updated payment info (${normalizedPayment.status}) for ${current.referenceNumber}`,
    fromStatus: current.status,
    toStatus: current.status,
    remarks: normalizedPayment.receiptNumber
      ? `Receipt: ${normalizedPayment.receiptNumber}`
      : normalizedPayment.remarks,
    actor,
  });

  return { id, referenceNumber: current.referenceNumber, audit };
}

/**
 * Admin Review: Pending Verification -> Ready for RAMIS Submission
 */
export async function approveApplicationForRamis(
  id,
  { verificationNotes = '', checklistVerification = {} } = {},
  actorUser = null
) {
  const firestore = requireFirestore();
  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);

  const result = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) {
      throw new Error('Application record was not found.');
    }

    const current = normalizeApplication(snap);
    assertValidTransition(current.status, ITFB_STATUS.READY_FOR_RAMIS);

    const updatedChecklist = {
      ownerNicCopy: {
        ...current.documentChecklist.ownerNicCopy,
        adminVerified:
          checklistVerification.ownerNicCopy ??
          current.documentChecklist.ownerNicCopy.adminVerified,
      },
      dsRegistrationCertificate: {
        ...current.documentChecklist.dsRegistrationCertificate,
        adminVerified:
          checklistVerification.dsRegistrationCertificate ??
          current.documentChecklist.dsRegistrationCertificate.adminVerified,
      },
    };

    tx.update(appRef, {
      status: ITFB_STATUS.READY_FOR_RAMIS,
      documentChecklist: updatedChecklist,
      correctionRemarks: '',
      reviewInfo: {
        ...current.reviewInfo,
        decision: 'Approved for RAMIS Submission',
        verificationNotes: String(verificationNotes || '').trim(),
        reviewedAt: serverTimestamp(),
        reviewedBy: actor,
        approvedForRamisAt: serverTimestamp(),
        approvedForRamisBy: actor,
      },
      updatedAt: serverTimestamp(),
      updatedBy: actor,
    });

    return {
      id,
      referenceNumber: current.referenceNumber,
      previousStatus: current.status,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: result.referenceNumber,
    action: 'APPROVED_FOR_RAMIS',
    summary: `Verified & approved ${result.referenceNumber} for RAMIS submission`,
    fromStatus: result.previousStatus,
    toStatus: ITFB_STATUS.READY_FOR_RAMIS,
    remarks: String(verificationNotes || '').trim(),
    actor,
  });

  return { ...result, audit };
}

/**
 * Admin Review: Pending Verification -> Correction Required
 */
export async function returnApplicationForCorrection(
  id,
  { correctionRemarks = '', checklistVerification = {} } = {},
  actorUser = null
) {
  const firestore = requireFirestore();
  const trimmedRemarks = String(correctionRemarks || '').trim();
  if (!trimmedRemarks) {
    const err = new Error('Correction remarks are required when returning an application.');
    err.code = 'itfb/validation-error';
    throw err;
  }

  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);

  const result = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) {
      throw new Error('Application record was not found.');
    }

    const current = normalizeApplication(snap);
    assertValidTransition(current.status, ITFB_STATUS.CORRECTION_REQUIRED);

    const updatedChecklist = {
      ownerNicCopy: {
        ...current.documentChecklist.ownerNicCopy,
        adminVerified:
          checklistVerification.ownerNicCopy ??
          current.documentChecklist.ownerNicCopy.adminVerified,
      },
      dsRegistrationCertificate: {
        ...current.documentChecklist.dsRegistrationCertificate,
        adminVerified:
          checklistVerification.dsRegistrationCertificate ??
          current.documentChecklist.dsRegistrationCertificate.adminVerified,
      },
    };

    tx.update(appRef, {
      status: ITFB_STATUS.CORRECTION_REQUIRED,
      documentChecklist: updatedChecklist,
      correctionRemarks: trimmedRemarks,
      reviewInfo: {
        ...current.reviewInfo,
        decision: 'Correction Required',
        correctionRemarks: trimmedRemarks,
        reviewedAt: serverTimestamp(),
        reviewedBy: actor,
        returnedAt: serverTimestamp(),
        returnedBy: actor,
      },
      updatedAt: serverTimestamp(),
      updatedBy: actor,
    });

    return {
      id,
      referenceNumber: current.referenceNumber,
      previousStatus: current.status,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: result.referenceNumber,
    action: 'RETURNED_FOR_CORRECTION',
    summary: `Returned ${result.referenceNumber} for applicant correction`,
    fromStatus: result.previousStatus,
    toStatus: ITFB_STATUS.CORRECTION_REQUIRED,
    remarks: trimmedRemarks,
    actor,
  });

  return { ...result, audit };
}

/**
 * RAMIS Processing: Ready for RAMIS Submission -> Submitted to RAMIS
 */
export async function markSubmittedToRamis(
  id,
  { ramisReferenceNumber = '', tinNumber = '', ramisRemarks = '' } = {},
  actorUser = null
) {
  const firestore = requireFirestore();
  const refNum = String(ramisReferenceNumber || '').trim();
  if (!refNum) {
    const err = new Error('RAMIS reference / acknowledgement number is required.');
    err.code = 'itfb/validation-error';
    throw err;
  }

  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);

  const result = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) {
      throw new Error('Application record was not found.');
    }

    const current = normalizeApplication(snap);
    assertValidTransition(current.status, ITFB_STATUS.SUBMITTED_TO_RAMIS);

    tx.update(appRef, {
      status: ITFB_STATUS.SUBMITTED_TO_RAMIS,
      ramisInfo: {
        ...current.ramisInfo,
        ramisReferenceNumber: refNum,
        tinNumber: String(tinNumber || current.ramisInfo?.tinNumber || '').trim(),
        ramisRemarks: String(ramisRemarks || '').trim(),
        submittedToRamisAt: serverTimestamp(),
        submittedToRamisBy: actor,
      },
      updatedAt: serverTimestamp(),
      updatedBy: actor,
    });

    return {
      id,
      referenceNumber: current.referenceNumber,
      previousStatus: current.status,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: result.referenceNumber,
    action: 'SUBMITTED_TO_RAMIS',
    summary: `Recorded RAMIS submission (${refNum}) for ${result.referenceNumber}`,
    fromStatus: result.previousStatus,
    toStatus: ITFB_STATUS.SUBMITTED_TO_RAMIS,
    remarks: String(ramisRemarks || '').trim() || `RAMIS Ref: ${refNum}`,
    actor,
  });

  return { ...result, audit };
}

/**
 * RAMIS Completion: Submitted to RAMIS -> Completed
 */
export async function completeItfbApplication(
  id,
  { tinNumber = '', ramisReferenceNumber = '', completionNotes = '' } = {},
  actorUser = null
) {
  const firestore = requireFirestore();
  const actor = buildActorSnapshot(actorUser);
  const appRef = doc(firestore, COLLECTIONS.APPLICATIONS, id);

  const result = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(appRef);
    if (!snap.exists()) {
      throw new Error('Application record was not found.');
    }

    const current = normalizeApplication(snap);
    assertValidTransition(current.status, ITFB_STATUS.COMPLETED);

    tx.update(appRef, {
      status: ITFB_STATUS.COMPLETED,
      ramisInfo: {
        ...current.ramisInfo,
        ramisReferenceNumber:
          String(ramisReferenceNumber || '').trim() ||
          current.ramisInfo?.ramisReferenceNumber ||
          '',
        tinNumber:
          String(tinNumber || '').trim() || current.ramisInfo?.tinNumber || '',
        completionNotes: String(completionNotes || '').trim(),
        completedAt: serverTimestamp(),
        completedBy: actor,
      },
      updatedAt: serverTimestamp(),
      updatedBy: actor,
    });

    return {
      id,
      referenceNumber: current.referenceNumber,
      previousStatus: current.status,
    };
  });

  const audit = await recordApplicationAudit({
    applicationId: id,
    referenceNumber: result.referenceNumber,
    action: 'APPLICATION_COMPLETED',
    summary: `Marked ITFB application ${result.referenceNumber} as Completed`,
    fromStatus: result.previousStatus,
    toStatus: ITFB_STATUS.COMPLETED,
    remarks: String(completionNotes || '').trim(),
    actor,
  });

  return { ...result, audit };
}
