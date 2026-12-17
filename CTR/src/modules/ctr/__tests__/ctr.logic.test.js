import { describe, expect, it } from 'vitest';
import {
  CTR_DOCUMENT_CHECKLIST,
  CTR_DOCUMENT_STATUS,
  CTR_PAYMENT_STATUS,
  CTR_ROLES,
  CTR_STATUS,
} from '../constants';
import { computeApplicationKpis } from '../hooks/useCTRApplications';
import { computeDocumentSummary, isRealStoredDocument } from '../utils/documents';
import { calculateCtrFees } from '../utils/fees';
import { filterApplications } from '../utils/filters';
import {
  createEmptyApplication,
  createEmptyDirector,
  syncComputedApplicationFields,
} from '../utils/formModel';
import { formatCtrReference, isValidCtrReference } from '../utils/reference';
import {
  validateDraft,
  validateFullSubmission,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from '../utils/validation';
import { canTransition, getAvailableTransitions, isEditableStatus } from '../utils/workflow';

function buildCompleteApp(overrides = {}) {
  const base = createEmptyApplication();
  const app = {
    ...base,
    company: {
      ...base.company,
      name: 'Lanka Horizon (Pvt) Ltd',
      registrationNumber: 'PV 00987654',
      entityType: 'private_limited',
      incorporationDate: '2024-05-10',
      businessNature: 'Enterprise Software Consulting',
      registeredAddress: '45 Galle Road, Colombo 03',
      district: 'Colombo',
      email: 'finance@lankahorizon.lk',
      phone: '+94 11 234 5678',
      contactPersonName: 'Nimal Perera',
      contactPersonDesignation: 'Finance Director',
    },
    directors: [
      {
        ...createEmptyDirector(0),
        fullName: 'Nimal Perera',
        nicOrPassport: '198812345678',
        designation: 'Managing Director',
        email: 'nimal@lankahorizon.lk',
        phone: '+94 77 123 4567',
      },
    ],
    ...overrides,
  };
  return syncComputedApplicationFields(app);
}

function buildCompleteDocsMap() {
  const docs = {};
  for (const item of CTR_DOCUMENT_CHECKLIST.filter((d) => d.required)) {
    docs[item.key] = {
      docKey: item.key,
      fileName: `${item.key}.pdf`,
      storagePath: `ctr/app1/documents/${item.key}/${item.key}.pdf`,
      size: 20480,
      contentType: 'application/pdf',
    };
  }
  return docs;
}

describe('CTR Fee Calculation', () => {
  it('calculates base fee for Private Limited with included directors', () => {
    const fees = calculateCtrFees({
      entityType: 'private_limited',
      directorCount: 2,
      expeditedProcessing: false,
      discount: 0,
    });
    expect(fees.baseFee).toBe(15000);
    expect(fees.extraDirectorsCount).toBe(0);
    expect(fees.extraDirectorFee).toBe(0);
    expect(fees.totalFee).toBe(15000);
  });

  it('adds extra director fees and priority processing accurately', () => {
    const fees = calculateCtrFees({
      entityType: 'public_limited',
      directorCount: 4,
      expeditedProcessing: true,
      discount: 5000,
    });
    expect(fees.baseFee).toBe(25000);
    expect(fees.extraDirectorsCount).toBe(2);
    expect(fees.extraDirectorFee).toBe(5000);
    expect(fees.expeditedFee).toBe(7500);
    expect(fees.subtotal).toBe(37500);
    expect(fees.totalFee).toBe(32500);
  });

  it('caps discount so total fee never becomes negative', () => {
    const fees = calculateCtrFees({
      entityType: 'private_limited',
      directorCount: 1,
      discount: 999999,
    });
    expect(fees.totalFee).toBe(0);
    expect(fees.discount).toBe(15000);
  });
});

describe('CTR Reference Formatting', () => {
  it('generates zero-padded CTR references', () => {
    expect(formatCtrReference(2026, 1)).toBe('CTR-2026-0001');
    expect(formatCtrReference(2026, 42)).toBe('CTR-2026-0042');
    expect(formatCtrReference(2026, 12345)).toBe('CTR-2026-12345');
  });

  it('validates CTR reference patterns', () => {
    expect(isValidCtrReference('CTR-2026-0001')).toBe(true);
    expect(isValidCtrReference('CRG-2026-0001')).toBe(false);
    expect(isValidCtrReference('CTR-26-1')).toBe(false);
  });
});

describe('CTR Document Readiness & Anti-Fake Protection', () => {
  it('rejects placeholder, fake, or dummy document records', () => {
    expect(isRealStoredDocument({ fileName: 'fake.pdf', storagePath: 'x', size: 100, isFake: true })).toBe(false);
    expect(isRealStoredDocument({ fileName: 'placeholder.pdf', storagePath: 'x', size: 100, isPlaceholder: true })).toBe(false);
    expect(isRealStoredDocument({ fileName: 'missing.pdf', storagePath: '', size: 100 })).toBe(false);
    expect(isRealStoredDocument({ fileName: 'empty.pdf', storagePath: 'ctr/1/a.pdf', size: 0 })).toBe(false);
  });

  it('reports Document Pending when required docs are missing', () => {
    const summary = computeDocumentSummary({});
    expect(summary.status).toBe(CTR_DOCUMENT_STATUS.PENDING);
    expect(summary.missingRequiredCount).toBe(4);
    expect(summary.uploadedRequiredCount).toBe(0);
  });

  it('reports partial status when only some required docs are uploaded', () => {
    const summary = computeDocumentSummary({
      incorporation_certificate: {
        fileName: 'inc.pdf',
        storagePath: 'ctr/1/documents/incorporation_certificate/inc.pdf',
        size: 1024,
      },
    });
    expect(summary.status).toBe(CTR_DOCUMENT_STATUS.PARTIAL);
    expect(summary.uploadedRequiredCount).toBe(1);
    expect(summary.missingRequiredCount).toBe(3);
  });

  it('reports complete only when all required docs are genuinely stored', () => {
    const summary = computeDocumentSummary(buildCompleteDocsMap());
    expect(summary.status).toBe(CTR_DOCUMENT_STATUS.COMPLETE);
    expect(summary.missingRequiredCount).toBe(0);
  });
});

describe('CTR Form Validation', () => {
  it('requires only company name for drafts', () => {
    const empty = createEmptyApplication();
    expect(validateDraft(empty).valid).toBe(false);
    empty.company.name = 'Draft Co';
    expect(validateDraft(empty).valid).toBe(true);
  });

  it('validates step 1 company fields and email format', () => {
    const app = buildCompleteApp();
    expect(validateStep1(app).valid).toBe(true);
    app.company.email = 'not-an-email';
    expect(validateStep1(app).valid).toBe(false);
    expect(validateStep1(app).errors['company.email']).toBeDefined();
  });

  it('detects duplicate NIC/Passport across directors in step 2', () => {
    const app = buildCompleteApp({
      directors: [
        { ...createEmptyDirector(0), fullName: 'Director A', nicOrPassport: '199012345678', designation: 'Director' },
        { ...createEmptyDirector(1), fullName: 'Director B', nicOrPassport: '199012345678', designation: 'Director' },
      ],
    });
    const res = validateStep2(app);
    expect(res.valid).toBe(false);
    expect(res.errors['directors.1.nicOrPassport']).toMatch(/Duplicate/i);
  });

  it('blocks standard submission when required documents are missing', () => {
    const app = buildCompleteApp();
    expect(validateStep3(app, { allowDevDummyBypass: false }).valid).toBe(false);
    expect(validateFullSubmission(app, { allowDevDummyBypass: false }).valid).toBe(false);
  });

  it('allows full submission when all required docs exist or when dev bypass is explicitly passed', () => {
    const appWithoutDocs = buildCompleteApp();
    expect(validateFullSubmission(appWithoutDocs, { allowDevDummyBypass: true }).valid).toBe(true);

    const appWithDocs = buildCompleteApp({ documents: buildCompleteDocsMap() });
    expect(validateFullSubmission(appWithDocs, { allowDevDummyBypass: false }).valid).toBe(true);
  });

  it('enforces receipt reference when payment amount is recorded', () => {
    const app = buildCompleteApp({
      payment: { amountPaid: 5000, receiptNumber: '' },
    });
    const res = validateStep4(app);
    expect(res.valid).toBe(false);
    expect(res.errors['payment.receiptNumber']).toBeDefined();
  });

  it('derives unpaid, partial, and paid statuses accurately', () => {
    const unpaid = syncComputedApplicationFields(buildCompleteApp({ payment: { amountPaid: 0 } }));
    expect(unpaid.payment.status).toBe(CTR_PAYMENT_STATUS.UNPAID);
    expect(unpaid.payment.balanceDue).toBe(15000);

    const partial = syncComputedApplicationFields(
      buildCompleteApp({ payment: { amountPaid: 5000, receiptNumber: 'RCPT-1' } })
    );
    expect(partial.payment.status).toBe(CTR_PAYMENT_STATUS.PARTIAL);
    expect(partial.payment.balanceDue).toBe(10000);

    const paid = syncComputedApplicationFields(
      buildCompleteApp({ payment: { amountPaid: 15000, receiptNumber: 'RCPT-2' } })
    );
    expect(paid.payment.status).toBe(CTR_PAYMENT_STATUS.PAID);
    expect(paid.payment.balanceDue).toBe(0);
  });
});

describe('CTR Workflow & Role Permissions', () => {
  it('allows valid staff transitions only', () => {
    expect(canTransition(CTR_STATUS.DRAFT, CTR_STATUS.PENDING_VERIFICATION, CTR_ROLES.STAFF).allowed).toBe(true);
    expect(canTransition(CTR_STATUS.CORRECTION_REQUIRED, CTR_STATUS.RESUBMITTED, CTR_ROLES.STAFF).allowed).toBe(true);
    expect(canTransition(CTR_STATUS.PENDING_VERIFICATION, CTR_STATUS.VERIFIED, CTR_ROLES.STAFF).allowed).toBe(false);
    expect(canTransition(CTR_STATUS.VERIFIED, CTR_STATUS.RAMIS_SUBMITTED, CTR_ROLES.STAFF).allowed).toBe(false);
    expect(canTransition(CTR_STATUS.RAMIS_SUBMITTED, CTR_STATUS.TIN_RECORDED, CTR_ROLES.STAFF).allowed).toBe(false);
  });

  it('blocks illegal workflow jumps even for admin', () => {
    expect(canTransition(CTR_STATUS.DRAFT, CTR_STATUS.COMPLETED, CTR_ROLES.ADMIN).allowed).toBe(false);
    expect(canTransition(CTR_STATUS.PENDING_VERIFICATION, CTR_STATUS.RAMIS_SUBMITTED, CTR_ROLES.ADMIN).allowed).toBe(false);
    expect(canTransition(CTR_STATUS.VERIFIED, CTR_STATUS.TIN_RECORDED, CTR_ROLES.ADMIN).allowed).toBe(false);
    expect(canTransition(CTR_STATUS.COMPLETED, CTR_STATUS.CORRECTION_REQUIRED, CTR_ROLES.ADMIN).allowed).toBe(false);
  });

  it('exposes exact allowed admin sequence', () => {
    expect(getAvailableTransitions(CTR_STATUS.PENDING_VERIFICATION, CTR_ROLES.ADMIN)).toEqual([
      CTR_STATUS.VERIFIED,
      CTR_STATUS.CORRECTION_REQUIRED,
      CTR_STATUS.REJECTED,
    ]);
    expect(getAvailableTransitions(CTR_STATUS.VERIFIED, CTR_ROLES.ADMIN)).toContain(CTR_STATUS.RAMIS_SUBMITTED);
    expect(getAvailableTransitions(CTR_STATUS.RAMIS_SUBMITTED, CTR_ROLES.ADMIN)).toEqual([CTR_STATUS.TIN_RECORDED]);
    expect(getAvailableTransitions(CTR_STATUS.TIN_RECORDED, CTR_ROLES.ADMIN)).toEqual([CTR_STATUS.COMPLETED]);
  });

  it('locks editing once submitted unless returned for correction', () => {
    expect(isEditableStatus(CTR_STATUS.DRAFT, CTR_ROLES.STAFF)).toBe(true);
    expect(isEditableStatus(CTR_STATUS.CORRECTION_REQUIRED, CTR_ROLES.STAFF)).toBe(true);
    expect(isEditableStatus(CTR_STATUS.PENDING_VERIFICATION, CTR_ROLES.STAFF)).toBe(false);
    expect(isEditableStatus(CTR_STATUS.COMPLETED, CTR_ROLES.ADMIN)).toBe(false);
  });
});

describe('CTR KPIs & Filtering', () => {
  it('computes real-time KPIs and filters by search/status/doc/payment', () => {
    const app1 = {
      ...buildCompleteApp(),
      id: '1',
      referenceNumber: 'CTR-2026-0001',
      status: CTR_STATUS.DRAFT,
    };
    const app2 = {
      ...buildCompleteApp({
        company: {
          ...buildCompleteApp().company,
          name: 'Ceylon Exports PLC',
          registrationNumber: 'PB 1234',
        },
        documents: buildCompleteDocsMap(),
        payment: { amountPaid: 15000, receiptNumber: 'R-99' },
      }),
      id: '2',
      referenceNumber: 'CTR-2026-0002',
      status: CTR_STATUS.COMPLETED,
      corporateTin: { tinNumber: '987654321' },
    };

    const kpis = computeApplicationKpis([app1, app2]);
    expect(kpis.total).toBe(2);
    expect(kpis.drafts).toBe(1);
    expect(kpis.completed).toBe(1);
    expect(kpis.documentPending).toBe(1);
    expect(kpis.unpaidCount).toBe(1);
    expect(kpis.totalFeeAmount).toBe(30000);
    expect(kpis.totalCollectedAmount).toBe(15000);

    expect(filterApplications([app1, app2], { searchTerm: '987654321' }).map((a) => a.id)).toEqual(['2']);
    expect(filterApplications([app1, app2], { statusFilter: CTR_STATUS.DRAFT }).map((a) => a.id)).toEqual(['1']);
    expect(filterApplications([app1, app2], { docFilter: CTR_DOCUMENT_STATUS.PENDING }).map((a) => a.id)).toEqual(['1']);
    expect(filterApplications([app1, app2], { paymentFilter: CTR_PAYMENT_STATUS.PAID }).map((a) => a.id)).toEqual(['2']);
  });
});
