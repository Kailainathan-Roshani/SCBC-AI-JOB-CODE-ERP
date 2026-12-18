import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DFM_STATUS } from '../constants/dfmConstants.js';
import { buildDfmReferenceNumber, formatActorLabel } from '../utils/formatters.js';
import {
  canAdminReview,
  canCompleteRecord,
  canCreateRecord,
  canDeleteDraft,
  canEditRecord,
  canRequestCorrection,
  canSubmitForReview,
  canVerifyRecord,
  canViewRecord,
  computeDashboardKpis,
  filterDfmRecords,
  isValidTransition,
  validateCorrectionRemarks,
} from '../utils/workflow.js';

const STAFF_A = { uid: 'staff-a', role: 'staff', active: true, displayName: 'Officer A' };
const STAFF_B = { uid: 'staff-b', role: 'staff', active: true, displayName: 'Officer B' };
const ADMIN = { uid: 'admin-1', role: 'admin', active: true, displayName: 'Senior Reviewer' };
const INACTIVE_STAFF = { uid: 'staff-x', role: 'staff', active: false };

describe('DFM Workflow, Permissions & Filters', () => {
  it('enforces exact allowed workflow transitions and rejects invalid ones', () => {
    assert.equal(isValidTransition(DFM_STATUS.DRAFT, DFM_STATUS.PENDING_REVIEW), true);
    assert.equal(isValidTransition(DFM_STATUS.PENDING_REVIEW, DFM_STATUS.CORRECTION_REQUIRED), true);
    assert.equal(isValidTransition(DFM_STATUS.CORRECTION_REQUIRED, DFM_STATUS.PENDING_REVIEW), true);
    assert.equal(isValidTransition(DFM_STATUS.PENDING_REVIEW, DFM_STATUS.VERIFIED), true);
    assert.equal(isValidTransition(DFM_STATUS.VERIFIED, DFM_STATUS.COMPLETED), true);

    // Invalid skips and reversals
    assert.equal(isValidTransition(DFM_STATUS.DRAFT, DFM_STATUS.VERIFIED), false);
    assert.equal(isValidTransition(DFM_STATUS.DRAFT, DFM_STATUS.COMPLETED), false);
    assert.equal(isValidTransition(DFM_STATUS.CORRECTION_REQUIRED, DFM_STATUS.VERIFIED), false);
    assert.equal(isValidTransition(DFM_STATUS.COMPLETED, DFM_STATUS.DRAFT), false);
    assert.equal(isValidTransition(DFM_STATUS.COMPLETED, DFM_STATUS.VERIFIED), false);
  });

  it('restricts staff to own records and blocks inactive or unauthorized users', () => {
    const rec = { id: '1', createdBy: 'staff-a', status: DFM_STATUS.DRAFT };

    assert.equal(canCreateRecord(STAFF_A), true);
    assert.equal(canCreateRecord(ADMIN), false);
    assert.equal(canCreateRecord(INACTIVE_STAFF), false);

    assert.equal(canViewRecord(rec, STAFF_A), true);
    assert.equal(canViewRecord(rec, STAFF_B), false);
    assert.equal(canViewRecord(rec, ADMIN), true);
    assert.equal(canViewRecord(rec, INACTIVE_STAFF), false);

    assert.equal(canEditRecord(rec, STAFF_A), true);
    assert.equal(canEditRecord(rec, STAFF_B), false);
    assert.equal(canEditRecord(rec, ADMIN), false);
    assert.equal(canDeleteDraft(rec, STAFF_A), true);
    assert.equal(canDeleteDraft(rec, STAFF_B), false);
    assert.equal(canSubmitForReview(rec, STAFF_A), true);
  });

  it('allows Admin verification/correction only on Pending Review and blocks Staff self-verification', () => {
    const pending = { id: '2', createdBy: 'staff-a', status: DFM_STATUS.PENDING_REVIEW };
    assert.equal(canAdminReview(pending, ADMIN), true);
    assert.equal(canVerifyRecord(pending, ADMIN), true);
    assert.equal(canRequestCorrection(pending, ADMIN), true);

    assert.equal(canAdminReview(pending, STAFF_A), false);
    assert.equal(canVerifyRecord(pending, STAFF_A), false);
    assert.equal(canEditRecord(pending, STAFF_A), false);
    assert.equal(canDeleteDraft(pending, STAFF_A), false);

    assert.equal(validateCorrectionRemarks('').valid, false);
    assert.equal(validateCorrectionRemarks('ok').valid, false);
    assert.equal(validateCorrectionRemarks('Please attach the signed payment voucher.').valid, true);
  });

  it('allows only assigned Staff to finalize Verified records and locks Completed records', () => {
    const verified = { id: '3', createdBy: 'staff-a', status: DFM_STATUS.VERIFIED };
    assert.equal(canCompleteRecord(verified, STAFF_A), true);
    assert.equal(canCompleteRecord(verified, STAFF_B), false);
    assert.equal(canCompleteRecord(verified, ADMIN), false);
    assert.equal(canEditRecord(verified, STAFF_A), false);

    const completed = { id: '4', createdBy: 'staff-a', status: DFM_STATUS.COMPLETED };
    assert.equal(canEditRecord(completed, STAFF_A), false);
    assert.equal(canDeleteDraft(completed, STAFF_A), false);
    assert.equal(canAdminReview(completed, ADMIN), false);
    assert.equal(canCompleteRecord(completed, STAFF_A), false);
  });

  it('computes dashboard KPIs and filters by search, status, and period dates accurately', () => {
    const records = [
      {
        id: '1',
        referenceNumber: 'DFM-2026-00001',
        clientName: 'Alpha Traders',
        brPvNumber: 'PV-111',
        tinNumber: 'TIN-900',
        monitoringStartDate: '2026-12-01',
        monitoringEndDate: '2026-12-07',
        status: DFM_STATUS.DRAFT,
      },
      {
        id: '2',
        referenceNumber: 'DFM-2026-00002',
        clientName: 'Beta Logistics',
        brPvNumber: 'BR-222',
        tinNumber: 'TIN-800',
        monitoringStartDate: '2026-12-08',
        monitoringEndDate: '2026-12-14',
        status: DFM_STATUS.PENDING_REVIEW,
      },
      {
        id: '3',
        referenceNumber: 'DFM-2026-00003',
        clientName: 'Gamma Services',
        brPvNumber: 'PV-333',
        tinNumber: 'TIN-700',
        monitoringStartDate: '2026-11-01',
        monitoringEndDate: '2026-11-30',
        status: DFM_STATUS.COMPLETED,
      },
    ];

    const kpis = computeDashboardKpis(records);
    assert.deepEqual(kpis, {
      total: 3,
      draft: 1,
      pendingReview: 1,
      correctionRequired: 0,
      verified: 0,
      completed: 1,
    });

    assert.equal(filterDfmRecords(records, { search: 'BR-222' }).length, 1);
    assert.equal(filterDfmRecords(records, { search: 'TIN-700' }).length, 1);
    assert.equal(filterDfmRecords(records, { search: 'DFM-2026-00001' }).length, 1);
    assert.equal(filterDfmRecords(records, { status: DFM_STATUS.PENDING_REVIEW }).length, 1);
    assert.equal(filterDfmRecords(records, { dateFrom: '2026-12-01' }).length, 2);
    assert.equal(filterDfmRecords(records, { dateTo: '2026-11-30' }).length, 1);
  });

  it('formats reference numbers and hides accidental email addresses in actor labels', () => {
    assert.equal(buildDfmReferenceNumber(2026, 1), 'DFM-2026-00001');
    assert.equal(buildDfmReferenceNumber(2026, 42), 'DFM-2026-00042');
    assert.equal(formatActorLabel('user@example.com', 'staff'), 'Staff Officer');
    assert.equal(formatActorLabel('user@example.com', 'admin'), 'Admin Reviewer');
    assert.equal(formatActorLabel('K. Silva', 'staff'), 'K. Silva');
  });
});
