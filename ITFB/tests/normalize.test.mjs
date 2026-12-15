import test from 'node:test';
import assert from 'node:assert/strict';
import { ITFB_STATUS } from '../src/constants/statuses.js';
import {
  computeDashboardMetrics,
  filterApplications,
  normalizeApplication,
} from '../src/utils/normalize.js';

test('normalizeApplication tolerates legacy field names cleanly', () => {
  const normalized = normalizeApplication('doc_1', {
    refNo: 'ITFB-2025-0099',
    ownerName: 'Nimal Silva',
    nicNumber: '851234567V',
    tradeName: 'Silva Hardware',
    dsRegNo: 'DS-9981',
    category: 'Sole Proprietorship',
    status: ITFB_STATUS.PENDING_VERIFICATION,
    supportingDocuments: {
      ownerNicCopy: true,
    },
  });

  assert.equal(normalized.id, 'doc_1');
  assert.equal(normalized.referenceNumber, 'ITFB-2025-0099');
  assert.equal(normalized.ownerFullName, 'Nimal Silva');
  assert.equal(normalized.ownerNic, '851234567V');
  assert.equal(normalized.businessName, 'Silva Hardware');
  assert.equal(normalized.dsRegistrationNumber, 'DS-9981');
  assert.equal(normalized.businessCategory, 'Sole Proprietorship');
  assert.equal(normalized.documentChecklist.ownerNicCopy.provided, true);
  assert.equal(
    normalized.documentChecklist.dsRegistrationCertificate.provided,
    false
  );
});

test('computeDashboardMetrics counts all 6 ITFB statuses accurately', () => {
  const apps = [
    { status: ITFB_STATUS.DRAFT },
    { status: ITFB_STATUS.DRAFT },
    { status: ITFB_STATUS.PENDING_VERIFICATION },
    { status: ITFB_STATUS.CORRECTION_REQUIRED },
    { status: ITFB_STATUS.READY_FOR_RAMIS },
    { status: ITFB_STATUS.SUBMITTED_TO_RAMIS },
    { status: ITFB_STATUS.COMPLETED },
  ];

  const metrics = computeDashboardMetrics(apps);
  assert.deepEqual(metrics, {
    total: 7,
    draft: 2,
    pendingVerification: 1,
    correctionRequired: 1,
    readyForRamis: 1,
    submittedToRamis: 1,
    completed: 1,
  });
});

test('filterApplications filters by search, status, category, and date range', () => {
  const apps = [
    normalizeApplication('1', {
      referenceNumber: 'ITFB-2026-0001',
      ownerFullName: 'Amal Fernando',
      ownerNic: '199111111111',
      businessName: 'Fernando Agro',
      dsRegistrationNumber: 'DS-001',
      businessCategory: 'Sole Proprietorship',
      status: ITFB_STATUS.PENDING_VERIFICATION,
      createdAt: '2026-05-10T10:00:00Z',
    }),
    normalizeApplication('2', {
      referenceNumber: 'ITFB-2026-0002',
      ownerFullName: 'Sita Jayawardena',
      ownerNic: '199222222222',
      businessName: 'Lanka Textiles',
      dsRegistrationNumber: 'DS-002',
      businessCategory: 'Partnership',
      status: ITFB_STATUS.COMPLETED,
      createdAt: '2026-06-15T10:00:00Z',
    }),
  ];

  assert.equal(
    filterApplications(apps, { search: 'fernando' }).length,
    1
  );
  assert.equal(
    filterApplications(apps, { status: ITFB_STATUS.COMPLETED }).length,
    1
  );
  assert.equal(
    filterApplications(apps, { category: 'Partnership' }).length,
    1
  );
  assert.equal(
    filterApplications(apps, { dateFrom: '2026-06-01', dateTo: '2026-06-30' })
      .length,
    1
  );
});
