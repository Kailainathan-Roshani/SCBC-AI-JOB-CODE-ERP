import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegistryKeySlug,
  isValidSriLankanNic,
  normalizeNic,
  validateForDraft,
  validateForSubmission,
} from '../src/utils/validators.js';
import { createInitialChecklist } from '../src/constants/checklist.js';
import { createInitialPayment } from '../src/constants/categories.js';

test('Sri Lankan NIC validation accepts old and new formats', () => {
  assert.equal(isValidSriLankanNic('901234567V'), true);
  assert.equal(isValidSriLankanNic('901234567x'), true);
  assert.equal(isValidSriLankanNic('199012345678'), true);
  assert.equal(isValidSriLankanNic('12345'), false);
  assert.equal(isValidSriLankanNic('19901234567A'), false);
  assert.equal(normalizeNic(' 901234567 v '), '901234567V');
});

test('registry key slug normalizes DS numbers cleanly', () => {
  assert.equal(buildRegistryKeySlug('DS', 'ds/wp/2026-014 '), 'DS_DS_WP_2026_014');
  assert.equal(buildRegistryKeySlug('DS', ''), '');
});

test('draft validation allows minimal record with owner or business name', () => {
  const emptyErrs = validateForDraft({
    ownerFullName: '',
    businessName: '',
    ownerNic: '',
  });
  assert.ok(emptyErrs.general);

  const validDraftErrs = validateForDraft({
    ownerFullName: 'Kamal Perera',
    businessName: '',
    ownerNic: '',
    payment: createInitialPayment(),
  });
  assert.deepEqual(validDraftErrs, {});
});

test('submission validation enforces owner, NIC, business, DS reg, and checklist', () => {
  const checklist = createInitialChecklist();
  const incompleteErrs = validateForSubmission({
    ownerFullName: 'Kamal Perera',
    ownerNic: '199012345678',
    businessName: 'Perera Traders',
    dsRegistrationNumber: 'DS/CMB/1022',
    documentChecklist: checklist,
    payment: createInitialPayment(),
  });
  assert.ok(incompleteErrs.checklist_ownerNicCopy);
  assert.ok(incompleteErrs.checklist_dsRegistrationCertificate);

  checklist.ownerNicCopy.provided = true;
  checklist.dsRegistrationCertificate.provided = true;

  const completeErrs = validateForSubmission({
    ownerFullName: 'Kamal Perera',
    ownerNic: '199012345678',
    businessName: 'Perera Traders',
    dsRegistrationNumber: 'DS/CMB/1022',
    documentChecklist: checklist,
    payment: createInitialPayment(),
  });
  assert.deepEqual(completeErrs, {});
});
