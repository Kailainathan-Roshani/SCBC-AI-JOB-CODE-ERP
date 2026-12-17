import { describe, expect, it } from 'vitest';
import { filterItfdApplications } from '../components/ApplicationFilters';
import { computeKpiCounts } from '../components/KpiCards';
import { getItfdCollections } from '../constants/collections';
import { DOCUMENT_AVAILABILITY } from '../constants/documents';
import {
  APPLICATION_STATUS,
  IDENTIFICATION_TYPE,
  PAYMENT_STATUS,
} from '../constants/statuses';
import { buildReportsMetrics } from '../pages/ReportsPage';
import { getSafeActorLabel } from '../utils/formatters';
import {
  calculateFeeTotals,
  calculateIncomeTotals,
  createInitialApplicationForm,
} from '../utils/formModel';
import { buildRegistryKey, normalizePvNumber } from '../utils/normalizers';
import {
  isValidCalendarDate,
  isValidNic,
  isValidPassport,
  validateDocumentFile,
  validateDraftForm,
  validateForSubmission,
} from '../utils/validation';
import {
  assertValidTransition,
  canTransitionStatus,
  canUserAccessProduction,
  canUserPerformAdminReview,
} from '../utils/workflow';

function makeCompleteValidForm() {
  const form = createInitialApplicationForm();
  form.directorFullName = 'Nimal Perera';
  form.identificationType = IDENTIFICATION_TYPE.NIC;
  form.nicNumber = '851234567V';
  form.personalTin = '123456789';
  form.contactNumber = '+94 77 123 4567';
  form.residentialAddress = '12 Galle Road, Colombo 03';
  form.companyName = 'Lanka Horizon Holdings (Pvt) Ltd';
  form.pvRegistrationNumber = 'PV 0012345';
  form.companyAddress = '45 Union Place, Colombo 02';
  form.directorAppointmentDate = '2021-05-10';
  form.assessmentYear = '2025/2026';
  form.directorFees = '500000';
  form.salaryFromCompany = '1200000';
  form.dividendIncome = '250000';
  form.otherPersonalIncome = '50000';
  form.documents.nicPassportCopy.availabilityStatus =
    DOCUMENT_AVAILABILITY.AVAILABLE;
  form.documents.directorProof.availabilityStatus =
    DOCUMENT_AVAILABILITY.AVAILABLE;
  form.documents.directorFeeVouchers.availabilityStatus =
    DOCUMENT_AVAILABILITY.AVAILABLE;
  form.documents.salaryVouchers.availabilityStatus =
    DOCUMENT_AVAILABILITY.NOT_APPLICABLE;
  form.documents.bankStatements.availabilityStatus =
    DOCUMENT_AVAILABILITY.AVAILABLE;
  form.governmentFee = '5000';
  form.serviceFee = '15000';
  form.paidAmount = '20000';
  form.paymentStatus = PAYMENT_STATUS.PAID;
  form.paymentDate = '2026-01-15';
  form.receiptNumber = 'RCP-2026-009';
  return form;
}

describe('ITFD Core Validation & Calculations', () => {
  it('validates 9-digit V/X and 12-digit NIC numbers', () => {
    expect(isValidNic('901234567V')).toBe(true);
    expect(isValidNic('901234567x')).toBe(true);
    expect(isValidNic('199012345678')).toBe(true);
    expect(isValidNic('901234567A')).toBe(false);
    expect(isValidNic('12345')).toBe(false);
  });

  it('validates passport numbers and conditional ID requirement', () => {
    expect(isValidPassport('N1234567')).toBe(true);
    expect(isValidPassport('12')).toBe(false);

    const form = makeCompleteValidForm();
    form.identificationType = IDENTIFICATION_TYPE.PASSPORT;
    form.nicNumber = '';
    form.passportNumber = 'N8765432';
    const res = validateForSubmission(form);
    expect(res.isValid).toBe(true);
  });

  it('rejects invalid or future calendar dates', () => {
    expect(isValidCalendarDate('2024-02-29', { allowFuture: false })).toBe(true);
    expect(isValidCalendarDate('2023-02-29', { allowFuture: false })).toBe(false);
    expect(isValidCalendarDate('2099-01-01', { allowFuture: false })).toBe(false);
  });

  it('computes income sums and fee totals accurately', () => {
    const form = makeCompleteValidForm();
    const income = calculateIncomeTotals(form);
    expect(income.totalDeclaredIncome).toBe(2000000);

    const fees = calculateFeeTotals(form);
    expect(fees.totalFee).toBe(20000);
    expect(fees.balanceDue).toBe(0);
  });

  it('rejects negative income and inconsistent payment status', () => {
    const form = makeCompleteValidForm();
    form.directorFees = '-100';
    form.paymentStatus = PAYMENT_STATUS.PARTIAL;
    form.paidAmount = '20000'; // equal to totalFee, invalid for Partial
    const res = validateForSubmission(form);
    expect(res.isValid).toBe(false);
    expect(res.errors.directorFees).toBeDefined();
    expect(res.errors.paidAmount).toBeDefined();
  });

  it('allows minimal identification on Save Draft while validating entered fields', () => {
    const draft = createInitialApplicationForm();
    draft.directorFullName = 'Kamal Silva';
    draft.identificationType = IDENTIFICATION_TYPE.NIC;
    draft.nicNumber = '199112345678';
    expect(validateDraftForm(draft).isValid).toBe(true);

    draft.personalTin = 'BADTIN';
    expect(validateDraftForm(draft).isValid).toBe(false);
  });

  it('validates document file types and 10 MB limit', () => {
    expect(
      validateDocumentFile({
        name: 'nic.pdf',
        type: 'application/pdf',
        size: 1024 * 1024,
      }).valid
    ).toBe(true);

    expect(
      validateDocumentFile({
        name: 'huge.png',
        type: 'image/png',
        size: 11 * 1024 * 1024,
      }).valid
    ).toBe(false);

    expect(
      validateDocumentFile({
        name: 'script.exe',
        type: 'application/x-msdownload',
        size: 500,
      }).valid
    ).toBe(false);
  });
});

describe('Duplicate Prevention Registry Keys & Workflow Rules', () => {
  it('builds consistent composite registry keys and allows multiple companies per director', () => {
    expect(normalizePvNumber('pv 00123-45')).toBe('PV0012345');

    const app1 = makeCompleteValidForm();
    const app2 = makeCompleteValidForm();
    app2.pvRegistrationNumber = 'pv-0012345'; // same company formatted differently
    const app3 = makeCompleteValidForm();
    app3.pvRegistrationNumber = 'PV 9999999'; // second company for same director

    const k1 = buildRegistryKey(app1);
    const k2 = buildRegistryKey(app2);
    const k3 = buildRegistryKey(app3);

    expect(k1.key).toBe(k2.key);
    expect(k1.key).not.toBe(k3.key);
  });

  it('enforces allowed status transitions strictly', () => {
    expect(
      canTransitionStatus(
        APPLICATION_STATUS.DRAFT,
        APPLICATION_STATUS.PENDING_VERIFICATION
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUS.PENDING_VERIFICATION,
        APPLICATION_STATUS.READY_FOR_RAMIS
      )
    ).toBe(true);
    expect(
      canTransitionStatus(
        APPLICATION_STATUS.DRAFT,
        APPLICATION_STATUS.COMPLETED
      )
    ).toBe(false);
    expect(() =>
      assertValidTransition(
        APPLICATION_STATUS.DRAFT,
        APPLICATION_STATUS.COMPLETED
      )
    ).toThrow();
  });

  it('separates production and demo collections & restricts anonymous users in production', () => {
    const prod = getItfdCollections(false);
    const demo = getItfdCollections(true);

    expect(prod.applications).toBe('itfd_applications');
    expect(prod.counterPath).toBe('counters/itfd_applications');
    expect(demo.applications).toBe('itfd_demo_applications');
    expect(demo.counterPath).toBe('counters/itfd_demo_applications');

    const anonUser = { uid: 'anon1', isAnonymous: true, role: 'demo', active: true };
    const prodAdmin = { uid: 'adm1', isAnonymous: false, role: 'admin', active: true };
    const prodStaff = { uid: 'stf1', isAnonymous: false, role: 'staff', active: true };

    expect(canUserAccessProduction(anonUser, false)).toBe(false);
    expect(canUserPerformAdminReview(anonUser, false)).toBe(false);
    expect(canUserPerformAdminReview(prodStaff, false)).toBe(false);
    expect(canUserPerformAdminReview(prodAdmin, false)).toBe(true);
  });
});

describe('KPI, Filtering, Reports & Email Redaction', () => {
  const sampleApps = [
    {
      id: '1',
      referenceNumber: 'ITFD-2026-00001',
      directorFullName: 'Sunil Fernando',
      nicNumber: '881234567V',
      personalTin: '111222333',
      companyName: 'Alpha Exports Ltd',
      pvRegistrationNumber: 'PV00111',
      assessmentYear: '2025/2026',
      status: APPLICATION_STATUS.PENDING_VERIFICATION,
      paymentStatus: PAYMENT_STATUS.PAID,
      totalFee: 10000,
      paidAmount: 10000,
      createdAt: '2026-03-10T10:00:00Z',
    },
    {
      id: '2',
      referenceNumber: 'ITFD-2026-00002',
      directorFullName: 'Meera Jayawardena',
      passportNumber: 'N5544332',
      personalTin: '444555666',
      companyName: 'Beta Logistics Pvt Ltd',
      pvRegistrationNumber: 'PV00222',
      assessmentYear: '2024/2025',
      status: APPLICATION_STATUS.COMPLETED,
      paymentStatus: PAYMENT_STATUS.PARTIAL,
      totalFee: 25000,
      paidAmount: 10000,
      createdAt: '2026-03-12T10:00:00Z',
    },
  ];

  it('computes KPI counts and report metrics accurately', () => {
    const kpi = computeKpiCounts(sampleApps);
    expect(kpi.total).toBe(2);
    expect(kpi.pendingVerification).toBe(1);
    expect(kpi.completed).toBe(1);

    const report = buildReportsMetrics(sampleApps);
    expect(report.totalFees).toBe(35000);
    expect(report.totalPaid).toBe(20000);
    expect(report.outstandingFees).toBe(15000);
    expect(report.monthlyIntake).toEqual([{ month: '2026-03', count: 2 }]);
  });

  it('filters applications across director, NIC/Passport, TIN, company, PV, year, and status', () => {
    expect(filterItfdApplications(sampleApps, { search: 'PV00222' })).toHaveLength(1);
    expect(filterItfdApplications(sampleApps, { search: '111222333' })).toHaveLength(1);
    expect(
      filterItfdApplications(sampleApps, {
        assessmentYear: '2024/2025',
        status: APPLICATION_STATUS.COMPLETED,
      })
    ).toHaveLength(1);
  });

  it('never leaks email addresses in actor labels', () => {
    expect(
      getSafeActorLabel({ uid: 'uid123456', displayName: 'officer@scbc.lk' })
    ).not.toContain('@');
    expect(getSafeActorLabel('staff@example.com')).not.toContain('@');
    expect(getSafeActorLabel('Nimal Perera')).toBe('Nimal Perera');
  });
});
