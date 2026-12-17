import { beforeEach, describe, expect, it } from 'vitest';
import {
  CTR_DOCUMENT_STATUS,
  CTR_PAYMENT_STATUS,
  CTR_ROLES,
  CTR_STATUS,
  CTR_SUBMISSION_MODE,
} from '../constants';
import { ctrRepository } from '../services/ctrRepository';
import { ctrService } from '../services/ctrService';
import { createEmptyApplication, createEmptyDirector } from '../utils/formModel';

const STAFF_ACTOR = {
  uid: 'local-ctr-staff',
  role: CTR_ROLES.STAFF,
  displayName: 'CTR Officer',
};

const ADMIN_ACTOR = {
  uid: 'local-ctr-admin',
  role: CTR_ROLES.ADMIN,
  displayName: 'CTR Reviewer',
};

function makeValidFormData(overrides = {}) {
  const base = createEmptyApplication();
  return {
    ...base,
    company: {
      ...base.company,
      name: 'Apex Lanka Technologies (Pvt) Ltd',
      registrationNumber: 'PV 00456789',
      entityType: 'private_limited',
      incorporationDate: '2025-01-15',
      businessNature: 'Cloud Software Engineering',
      registeredAddress: '100 Duplication Road, Colombo 04',
      district: 'Colombo',
      email: 'accounts@apexlanka.lk',
      phone: '+94 11 456 7890',
      contactPersonName: 'Kasun Silva',
      contactPersonDesignation: 'Director',
    },
    directors: [
      {
        ...createEmptyDirector(0),
        fullName: 'Kasun Silva',
        nicOrPassport: '198912345678',
        designation: 'Managing Director',
      },
      {
        ...createEmptyDirector(1),
        fullName: 'Amaya Fernando',
        nicOrPassport: '199187654321',
        designation: 'Director',
      },
      {
        ...createEmptyDirector(2),
        fullName: 'Ruwan Jayasinghe',
        nicOrPassport: '198544332211',
        designation: 'Non-Executive Director',
      },
    ],
    ...overrides,
  };
}

describe('CTR Service End-to-End Lifecycle (Isolated Local Test Store)', () => {
  beforeEach(() => {
    ctrRepository.clearLocalTestStore();
  });

  it('saves drafts with unique sequential reference numbers and persists edits', async () => {
    const first = await ctrService.createDraft(makeValidFormData(), STAFF_ACTOR);
    expect(first.referenceNumber).toMatch(/^CTR-\d{4}-0001$/);
    expect(first.status).toBe(CTR_STATUS.DRAFT);
    expect(first.documentSummary.status).toBe(CTR_DOCUMENT_STATUS.PENDING);
    expect(first.fees.totalFee).toBe(17500); // 15000 base + 1 extra director (2500)

    const second = await ctrService.createDraft(
      makeValidFormData({
        company: {
          ...makeValidFormData().company,
          name: 'Second Entity (Pvt) Ltd',
        },
      }),
      STAFF_ACTOR
    );
    expect(second.referenceNumber).toMatch(/^CTR-\d{4}-0002$/);

    const updated = await ctrService.saveDraft(
      first.id,
      {
        ...first,
        company: {
          ...first.company,
          district: 'Kandy',
        },
      },
      STAFF_ACTOR
    );
    expect(updated.company.district).toBe('Kandy');
    expect(updated.referenceNumber).toBe(first.referenceNumber);

    const reloaded = await ctrRepository.getApplicationById(first.id);
    expect(reloaded.company.district).toBe('Kandy');
  });

  it('rejects standard submission without required documents and blocks unauthorized roles', async () => {
    const draft = await ctrService.createDraft(makeValidFormData(), STAFF_ACTOR);

    await expect(
      ctrService.submitApplication({
        applicationId: draft.id,
        formData: draft,
        actor: STAFF_ACTOR,
        devDummyBypass: false,
      })
    ).rejects.toThrow(/Document Pending/i);

    await expect(
      ctrService.createDraft(makeValidFormData(), { uid: 'anon', role: 'guest' })
    ).rejects.toThrow(/authorized/i);
  });

  it('completes full lifecycle via isolated dev dummy submission without fake upload records', async () => {
    const draft = await ctrService.createDraft(makeValidFormData(), STAFF_ACTOR);

    // Record partial payment
    const paidPartial = await ctrService.updatePayment(
      draft.id,
      {
        method: 'bank_transfer',
        amountPaid: 10000,
        receiptNumber: 'CEFTS-2026-001',
        paymentDate: '2026-12-10',
      },
      STAFF_ACTOR
    );
    expect(paidPartial.payment.status).toBe(CTR_PAYMENT_STATUS.PARTIAL);
    expect(paidPartial.payment.balanceDue).toBe(7500);

    // Submit with explicit dev dummy bypass
    const submitted = await ctrService.submitApplication({
      applicationId: draft.id,
      formData: paidPartial,
      actor: STAFF_ACTOR,
      devDummyBypass: true,
    });
    expect(submitted.status).toBe(CTR_STATUS.PENDING_VERIFICATION);
    expect(submitted.submissionMode).toBe(CTR_SUBMISSION_MODE.DEV_DUMMY_WITHOUT_DOCUMENTS);
    // Crucial: workflow status and document status stay separate with NO fake documents
    expect(submitted.documentSummary.status).toBe(CTR_DOCUMENT_STATUS.PENDING);
    expect(Object.keys(submitted.documents || {})).toHaveLength(0);

    // Staff cannot review or record RAMIS
    await expect(
      ctrService.reviewApplication(draft.id, { decision: 'verify' }, STAFF_ACTOR)
    ).rejects.toThrow(/Only Admin/i);

    // Admin requires remarks to request correction
    await expect(
      ctrService.reviewApplication(draft.id, { decision: 'request_correction', remarks: '' }, ADMIN_ACTOR)
    ).rejects.toThrow(/remarks are mandatory/i);

    // Admin requests correction
    const returned = await ctrService.reviewApplication(
      draft.id,
      { decision: 'request_correction', remarks: 'Please verify registered office address.' },
      ADMIN_ACTOR
    );
    expect(returned.status).toBe(CTR_STATUS.CORRECTION_REQUIRED);

    // Staff edits & resubmits
    const resubmitted = await ctrService.submitApplication({
      applicationId: draft.id,
      formData: {
        ...returned,
        company: {
          ...returned.company,
          registeredAddress: '100A Duplication Road, Colombo 04',
        },
      },
      actor: STAFF_ACTOR,
      devDummyBypass: true,
    });
    expect(resubmitted.status).toBe(CTR_STATUS.RESUBMITTED);

    // Admin tries illegal jump directly to TIN recorded -> rejected
    await expect(
      ctrService.recordCorporateTin(
        draft.id,
        { tinNumber: '123456789', issuedDate: '2026-12-12' },
        ADMIN_ACTOR
      )
    ).rejects.toThrow(/not permitted/i);

    // Admin verifies
    const verified = await ctrService.reviewApplication(
      draft.id,
      { decision: 'verify', remarks: 'All corporate data confirmed.' },
      ADMIN_ACTOR
    );
    expect(verified.status).toBe(CTR_STATUS.VERIFIED);

    // Admin records RAMIS filing
    const ramisFiled = await ctrService.recordRamisSubmission(
      draft.id,
      {
        ramisReference: 'RAMIS-CT-2026-882',
        submittedDate: '2026-12-14',
        irdOffice: 'Colombo Metro Office',
      },
      ADMIN_ACTOR
    );
    expect(ramisFiled.status).toBe(CTR_STATUS.RAMIS_SUBMITTED);
    expect(ramisFiled.ramisTracking.ramisReference).toBe('RAMIS-CT-2026-882');

    // Admin records Corporate TIN
    const tinRecorded = await ctrService.recordCorporateTin(
      draft.id,
      {
        tinNumber: '112233445',
        issuedDate: '2026-12-16',
        taxTypeEffectiveDate: '2026-04-01',
      },
      ADMIN_ACTOR
    );
    expect(tinRecorded.status).toBe(CTR_STATUS.TIN_RECORDED);
    expect(tinRecorded.corporateTin.tinNumber).toBe('112233445');

    // Admin completes application
    const completed = await ctrService.completeApplication(
      draft.id,
      { completionNotes: 'Handed over TIN certificate copy.' },
      ADMIN_ACTOR
    );
    expect(completed.status).toBe(CTR_STATUS.COMPLETED);

    // Check audit trail persisted
    await new Promise((resolve) => {
      const unsub = ctrRepository.subscribeActivity({ applicationId: draft.id }, (entries) => {
        expect(entries.length).toBeGreaterThanOrEqual(8);
        expect(entries.map((e) => e.action)).toContain('APPLICATION_COMPLETED');
        unsub();
        resolve();
      });
    });
  });

  it('rejects real file uploads gracefully when Cloud Storage is unavailable', async () => {
    const draft = await ctrService.createDraft(makeValidFormData(), STAFF_ACTOR);
    const mockFile = new File(['%PDF-1.4'], 'cert.pdf', { type: 'application/pdf' });

    await expect(
      ctrService.uploadDocument({
        applicationId: draft.id,
        docKey: 'incorporation_certificate',
        file: mockFile,
        actor: STAFF_ACTOR,
      })
    ).rejects.toThrow(/Document upload is unavailable/i);
  });
});
