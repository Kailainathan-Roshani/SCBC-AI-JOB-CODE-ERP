import { isDevDummySubmissionAllowed } from '../../../firebase';
import {
  CTR_DOCUMENT_CHECKLIST,
  CTR_PAYMENT_STATUS,
  CTR_ROLES,
  CTR_STATUS,
  CTR_SUBMISSION_MODE,
} from '../constants';
import { syncComputedApplicationFields } from '../utils/formModel';
import { validateDraft, validateFullSubmission } from '../utils/validation';
import { canTransition, isEditableStatus } from '../utils/workflow';
import {
  ctrRepository,
  CtrServiceError,
  getPersistenceMode,
  StorageUnavailableError,
} from './ctrRepository';

function assertAuthorizedActor(actor) {
  if (!actor || !actor.uid || ![CTR_ROLES.STAFF, CTR_ROLES.ADMIN].includes(actor.role)) {
    throw new CtrServiceError(
      'unauthorized',
      'An authorized Staff or Admin session is required to modify CTR applications.'
    );
  }
}

function buildActorMetadata(actor) {
  return {
    actorUid: actor.uid,
    actorRole: actor.role,
    actorName: actor.displayName || (actor.role === CTR_ROLES.ADMIN ? 'CTR Reviewer' : 'CTR Officer'),
  };
}

function sanitizeEditableFields(rawFormData) {
  const normalized = syncComputedApplicationFields(rawFormData);
  return {
    company: normalized.company,
    directors: normalized.directors,
    documents: normalized.documents,
    documentSummary: normalized.documentSummary,
    fees: normalized.fees,
    payment: normalized.payment,
  };
}

export const ctrService = {
  getBackendStatus() {
    return getPersistenceMode();
  },

  async createDraft(formData, actor) {
    assertAuthorizedActor(actor);

    const normalized = syncComputedApplicationFields(formData);
    const draftCheck = validateDraft(normalized);
    if (!draftCheck.valid) {
      throw new CtrServiceError('validation-error', Object.values(draftCheck.errors)[0], draftCheck.errors);
    }

    const referenceNumber = await ctrRepository.generateUniqueReference();
    const payload = {
      ...normalized,
      referenceNumber,
      status: CTR_STATUS.DRAFT,
      submissionMode: CTR_SUBMISSION_MODE.STANDARD,
      createdByUid: actor.uid,
      createdByRole: actor.role,
      submittedAt: null,
    };
    delete payload.id;

    const created = await ctrRepository.createApplication(payload);

    await ctrRepository.appendActivity({
      applicationId: created.id,
      referenceNumber: created.referenceNumber,
      companyName: created.company.name,
      action: 'DRAFT_CREATED',
      summary: `Draft ${created.referenceNumber} created for ${created.company.name}.`,
      fromStatus: null,
      toStatus: CTR_STATUS.DRAFT,
      ...buildActorMetadata(actor),
    });

    return created;
  },

  async saveDraft(applicationId, formData, actor) {
    assertAuthorizedActor(actor);

    if (!applicationId) {
      return this.createDraft(formData, actor);
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record could not be found.');
    }

    if (!isEditableStatus(existing.status, actor.role)) {
      throw new CtrServiceError(
        'edit-forbidden',
        `Applications in "${existing.status}" status cannot be edited directly.`
      );
    }

    const normalized = syncComputedApplicationFields({
      ...existing,
      ...formData,
      id: existing.id,
      referenceNumber: existing.referenceNumber,
      status: existing.status,
    });

    const draftCheck = validateDraft(normalized);
    if (!draftCheck.valid) {
      throw new CtrServiceError('validation-error', Object.values(draftCheck.errors)[0], draftCheck.errors);
    }

    const updated = await ctrRepository.updateApplication(applicationId, {
      ...sanitizeEditableFields(normalized),
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: normalized.company.name,
      action: existing.status === CTR_STATUS.CORRECTION_REQUIRED ? 'CORRECTION_SAVED' : 'DRAFT_UPDATED',
      summary: `Saved edits on ${existing.referenceNumber} (${normalized.company.name}).`,
      fromStatus: existing.status,
      toStatus: existing.status,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async submitApplication({ applicationId = null, formData, actor, devDummyBypass = false }) {
    assertAuthorizedActor(actor);

    const persistence = getPersistenceMode();
    const allowBypass = Boolean(
      devDummyBypass && (persistence.mode === 'local_test' || persistence.demoMode === true) && isDevDummySubmissionAllowed()
    );

    if (devDummyBypass && !allowBypass) {
      throw new CtrServiceError(
        'dummy-bypass-blocked',
        'Dummy submission without required documents is restricted strictly to isolated local development testing.'
      );
    }

    let existing = null;
    if (applicationId) {
      existing = await ctrRepository.getApplicationById(applicationId);
      if (!existing) {
        throw new CtrServiceError('not-found', 'Application record could not be found.');
      }
    }

    const fromStatus = existing?.status || CTR_STATUS.DRAFT;
    const targetStatus =
      fromStatus === CTR_STATUS.CORRECTION_REQUIRED
        ? CTR_STATUS.RESUBMITTED
        : CTR_STATUS.PENDING_VERIFICATION;

    const transition = canTransition(fromStatus, targetStatus, actor.role);
    if (!transition.allowed) {
      throw new CtrServiceError('invalid-transition', transition.reason);
    }

    const merged = syncComputedApplicationFields({
      ...(existing || {}),
      ...formData,
      id: existing?.id || null,
      referenceNumber: existing?.referenceNumber || '',
    });

    const validation = validateFullSubmission(merged, { allowDevDummyBypass: allowBypass });
    if (!validation.valid) {
      throw new CtrServiceError(
        'validation-error',
        Object.values(validation.errors)[0],
        validation.errors
      );
    }

    const submissionMode = allowBypass && merged.documentSummary.missingRequiredCount > 0
      ? CTR_SUBMISSION_MODE.DEV_DUMMY_WITHOUT_DOCUMENTS
      : CTR_SUBMISSION_MODE.STANDARD;

    let saved;
    if (!existing) {
      const referenceNumber = await ctrRepository.generateUniqueReference();
      const createPayload = {
        ...merged,
        referenceNumber,
        status: targetStatus,
        submissionMode,
        createdByUid: actor.uid,
        createdByRole: actor.role,
        submittedAt: new Date().toISOString(),
      };
      delete createPayload.id;
      saved = await ctrRepository.createApplication(createPayload);
    } else {
      saved = await ctrRepository.updateApplication(existing.id, {
        ...sanitizeEditableFields(merged),
        status: targetStatus,
        submissionMode,
        submittedAt: new Date().toISOString(),
      });
    }

    const actionCode =
      targetStatus === CTR_STATUS.RESUBMITTED ? 'RESUBMITTED' : 'SUBMITTED_FOR_VERIFICATION';
    const docNote =
      submissionMode === CTR_SUBMISSION_MODE.DEV_DUMMY_WITHOUT_DOCUMENTS
        ? ' [Local Dev Dummy Test Submission — Document Pending]'
        : '';

    await ctrRepository.appendActivity({
      applicationId: saved.id,
      referenceNumber: saved.referenceNumber,
      companyName: saved.company.name,
      action: actionCode,
      summary:
        targetStatus === CTR_STATUS.RESUBMITTED
          ? `Application ${saved.referenceNumber} resubmitted after corrections.${docNote}`
          : `Application ${saved.referenceNumber} submitted for verification.${docNote}`,
      fromStatus,
      toStatus: targetStatus,
      ...buildActorMetadata(actor),
    });

    return saved;
  },

  async reviewApplication(applicationId, { decision, remarks = '' }, actor) {
    assertAuthorizedActor(actor);
    if (actor.role !== CTR_ROLES.ADMIN) {
      throw new CtrServiceError('forbidden', 'Only Admin reviewers can verify, return, or reject applications.');
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    const statusByDecision = {
      verify: CTR_STATUS.VERIFIED,
      request_correction: CTR_STATUS.CORRECTION_REQUIRED,
      reject: CTR_STATUS.REJECTED,
    };

    const targetStatus = statusByDecision[decision];
    if (!targetStatus) {
      throw new CtrServiceError('invalid-decision', 'Unsupported administrative review decision.');
    }

    const transition = canTransition(existing.status, targetStatus, actor.role);
    if (!transition.allowed) {
      throw new CtrServiceError('invalid-transition', transition.reason);
    }

    const trimmedRemarks = String(remarks || '').trim();
    if (
      (targetStatus === CTR_STATUS.CORRECTION_REQUIRED || targetStatus === CTR_STATUS.REJECTED) &&
      !trimmedRemarks
    ) {
      throw new CtrServiceError(
        'validation-error',
        'Review remarks are mandatory when returning for correction or rejecting an application.'
      );
    }

    const updated = await ctrRepository.updateApplication(applicationId, {
      status: targetStatus,
      adminReview: {
        decision,
        remarks: trimmedRemarks,
        reviewedAt: new Date().toISOString(),
        reviewedByRole: actor.role,
        reviewedByName: actor.displayName || 'CTR Reviewer',
      },
    });

    const actionLabels = {
      verify: 'ADMIN_VERIFIED',
      request_correction: 'CORRECTION_REQUESTED',
      reject: 'APPLICATION_REJECTED',
    };

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: actionLabels[decision],
      summary: `Admin marked ${existing.referenceNumber} as ${targetStatus}${trimmedRemarks ? `: ${trimmedRemarks}` : '.'}`,
      fromStatus: existing.status,
      toStatus: targetStatus,
      notes: trimmedRemarks,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async recordRamisSubmission(applicationId, { ramisReference, submittedDate, irdOffice = '', officerNotes = '' }, actor) {
    assertAuthorizedActor(actor);
    if (actor.role !== CTR_ROLES.ADMIN) {
      throw new CtrServiceError('forbidden', 'Only Admin users can record RAMIS submissions.');
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    const transition = canTransition(existing.status, CTR_STATUS.RAMIS_SUBMITTED, actor.role);
    if (!transition.allowed) {
      throw new CtrServiceError('invalid-transition', transition.reason);
    }

    if (!String(ramisReference || '').trim()) {
      throw new CtrServiceError('validation-error', 'RAMIS submission reference number is required.');
    }
    if (!String(submittedDate || '').trim()) {
      throw new CtrServiceError('validation-error', 'RAMIS submission date is required.');
    }

    const updated = await ctrRepository.updateApplication(applicationId, {
      status: CTR_STATUS.RAMIS_SUBMITTED,
      ramisTracking: {
        ramisReference: String(ramisReference).trim(),
        submittedDate: String(submittedDate).trim(),
        irdOffice: String(irdOffice || '').trim(),
        officerNotes: String(officerNotes || '').trim(),
        recordedAt: new Date().toISOString(),
      },
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'RAMIS_SUBMITTED',
      summary: `Recorded RAMIS filing (${String(ramisReference).trim()}) for ${existing.referenceNumber}.`,
      fromStatus: existing.status,
      toStatus: CTR_STATUS.RAMIS_SUBMITTED,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async recordCorporateTin(
    applicationId,
    { tinNumber, issuedDate, taxTypeEffectiveDate = '', certificateNotes = '' },
    actor
  ) {
    assertAuthorizedActor(actor);
    if (actor.role !== CTR_ROLES.ADMIN) {
      throw new CtrServiceError('forbidden', 'Only Admin users can record Corporate TIN numbers.');
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    const transition = canTransition(existing.status, CTR_STATUS.TIN_RECORDED, actor.role);
    if (!transition.allowed) {
      throw new CtrServiceError('invalid-transition', transition.reason);
    }

    const cleanTin = String(tinNumber || '').trim();
    if (!cleanTin || !/^[A-Za-z0-9-]{6,20}$/.test(cleanTin)) {
      throw new CtrServiceError(
        'validation-error',
        'Enter a valid Corporate TIN (6-20 alphanumeric characters).'
      );
    }
    if (!String(issuedDate || '').trim()) {
      throw new CtrServiceError('validation-error', 'Corporate TIN issue date is required.');
    }

    const updated = await ctrRepository.updateApplication(applicationId, {
      status: CTR_STATUS.TIN_RECORDED,
      corporateTin: {
        tinNumber: cleanTin,
        issuedDate: String(issuedDate).trim(),
        taxTypeEffectiveDate: String(taxTypeEffectiveDate || '').trim(),
        certificateNotes: String(certificateNotes || '').trim(),
        recordedAt: new Date().toISOString(),
      },
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'CORPORATE_TIN_RECORDED',
      summary: `Recorded Corporate TIN ${cleanTin} for ${existing.referenceNumber}.`,
      fromStatus: existing.status,
      toStatus: CTR_STATUS.TIN_RECORDED,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async completeApplication(applicationId, { completionNotes = '' } = {}, actor) {
    assertAuthorizedActor(actor);
    if (actor.role !== CTR_ROLES.ADMIN) {
      throw new CtrServiceError('forbidden', 'Only Admin users can mark CTR applications as Completed.');
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    const transition = canTransition(existing.status, CTR_STATUS.COMPLETED, actor.role);
    if (!transition.allowed) {
      throw new CtrServiceError('invalid-transition', transition.reason);
    }

    if (!existing.corporateTin?.tinNumber?.trim()) {
      throw new CtrServiceError(
        'validation-error',
        'A Corporate TIN must be recorded before completing the application.'
      );
    }

    const updated = await ctrRepository.updateApplication(applicationId, {
      status: CTR_STATUS.COMPLETED,
      completion: {
        completedAt: new Date().toISOString(),
        completionNotes: String(completionNotes || '').trim(),
      },
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'APPLICATION_COMPLETED',
      summary: `Completed CTR registration ${existing.referenceNumber} (TIN: ${existing.corporateTin.tinNumber}).`,
      fromStatus: existing.status,
      toStatus: CTR_STATUS.COMPLETED,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async updatePayment(applicationId, paymentInput, actor) {
    assertAuthorizedActor(actor);
    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    if (actor.role === CTR_ROLES.STAFF && !isEditableStatus(existing.status, actor.role)) {
      throw new CtrServiceError(
        'forbidden',
        'Staff can update payment details only while the application is in Draft or Correction Required status.'
      );
    }

    const totalFee = Number(existing.fees?.totalFee || 0);
    const amountPaid = Math.max(0, Number(paymentInput?.amountPaid || 0));

    if (amountPaid > totalFee) {
      throw new CtrServiceError(
        'validation-error',
        'Amount paid cannot exceed the calculated total fee.'
      );
    }

    if (amountPaid > 0 && !String(paymentInput?.receiptNumber || '').trim()) {
      throw new CtrServiceError(
        'validation-error',
        'Payment receipt or transaction reference is required when recording a payment.'
      );
    }

    const derivedStatus =
      amountPaid <= 0
        ? CTR_PAYMENT_STATUS.UNPAID
        : amountPaid >= totalFee && totalFee > 0
          ? CTR_PAYMENT_STATUS.PAID
          : CTR_PAYMENT_STATUS.PARTIAL;

    const updatedPayment = {
      status: derivedStatus,
      method: paymentInput?.method || existing.payment?.method || 'bank_transfer',
      amountPaid,
      balanceDue: Math.max(0, totalFee - amountPaid),
      receiptNumber: String(paymentInput?.receiptNumber || '').trim(),
      paymentDate: String(paymentInput?.paymentDate || '').trim(),
      notes: String(paymentInput?.notes || '').trim(),
      updatedAt: new Date().toISOString(),
    };

    const updated = await ctrRepository.updateApplication(applicationId, {
      payment: updatedPayment,
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'PAYMENT_UPDATED',
      summary: `Payment updated on ${existing.referenceNumber}: ${derivedStatus.toUpperCase()} (${amountPaid} / ${totalFee}).`,
      fromStatus: existing.status,
      toStatus: existing.status,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async uploadDocument({ applicationId, docKey, file, actor }) {
    assertAuthorizedActor(actor);

    const checklistItem = CTR_DOCUMENT_CHECKLIST.find((item) => item.key === docKey);
    if (!checklistItem) {
      throw new CtrServiceError('invalid-doc-key', 'Unknown document requirement selected.');
    }

    if (!file) {
      throw new CtrServiceError('validation-error', 'Select a file to upload.');
    }

    if (!checklistItem.acceptedFormats.includes(file.type)) {
      throw new CtrServiceError(
        'validation-error',
        'Only PDF, JPG, or PNG files are accepted for CTR supporting documents.'
      );
    }

    const maxBytes = checklistItem.maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new CtrServiceError(
        'validation-error',
        `File exceeds maximum size of ${checklistItem.maxSizeMb} MB.`
      );
    }

    const persistence = getPersistenceMode();
    if (!persistence.storageAvailable) {
      throw new StorageUnavailableError();
    }

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError(
        'save-draft-first',
        'Save the draft application first before uploading supporting documents.'
      );
    }

    if (!isEditableStatus(existing.status, actor.role)) {
      throw new CtrServiceError(
        'edit-forbidden',
        'Documents can only be modified while the application is in Draft or Correction Required status.'
      );
    }

    const uploadedMeta = await ctrRepository.uploadDocumentFile(applicationId, docKey, file, actor);
    const nextDocuments = {
      ...(existing.documents || {}),
      [docKey]: uploadedMeta,
    };
    const synced = syncComputedApplicationFields({
      ...existing,
      documents: nextDocuments,
    });

    const updated = await ctrRepository.updateApplication(applicationId, {
      documents: synced.documents,
      documentSummary: synced.documentSummary,
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'DOCUMENT_UPLOADED',
      summary: `Uploaded "${checklistItem.label}" (${file.name}) for ${existing.referenceNumber}.`,
      fromStatus: existing.status,
      toStatus: existing.status,
      ...buildActorMetadata(actor),
    });

    return updated;
  },

  async removeDocument({ applicationId, docKey, actor }) {
    assertAuthorizedActor(actor);

    const existing = await ctrRepository.getApplicationById(applicationId);
    if (!existing) {
      throw new CtrServiceError('not-found', 'Application record not found.');
    }

    if (!isEditableStatus(existing.status, actor.role)) {
      throw new CtrServiceError(
        'edit-forbidden',
        'Documents can only be removed while the application is in Draft or Correction Required status.'
      );
    }

    const existingDoc = existing.documents?.[docKey];
    if (existingDoc?.storagePath) {
      await ctrRepository.deleteDocumentFile(existingDoc.storagePath);
    }

    const nextDocuments = { ...(existing.documents || {}) };
    delete nextDocuments[docKey];

    const synced = syncComputedApplicationFields({
      ...existing,
      documents: nextDocuments,
    });

    const updated = await ctrRepository.updateApplication(applicationId, {
      documents: synced.documents,
      documentSummary: synced.documentSummary,
    });

    await ctrRepository.appendActivity({
      applicationId,
      referenceNumber: existing.referenceNumber,
      companyName: existing.company?.name || '',
      action: 'DOCUMENT_REMOVED',
      summary: `Removed document "${docKey}" from ${existing.referenceNumber}.`,
      fromStatus: existing.status,
      toStatus: existing.status,
      ...buildActorMetadata(actor),
    });

    return updated;
  },
};
