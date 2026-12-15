import test from 'node:test';
import assert from 'node:assert/strict';
import { ITFB_STATUS } from '../src/constants/statuses.js';
import {
  assertValidTransition,
  canTransition,
  isDeletableStatus,
  isEditableStatus,
  isPaymentEditableStatus,
} from '../src/constants/workflow.js';

test('allowed ITFB workflow transitions succeed', () => {
  assert.equal(
    canTransition(ITFB_STATUS.DRAFT, ITFB_STATUS.PENDING_VERIFICATION),
    true
  );
  assert.equal(
    canTransition(
      ITFB_STATUS.PENDING_VERIFICATION,
      ITFB_STATUS.CORRECTION_REQUIRED
    ),
    true
  );
  assert.equal(
    canTransition(ITFB_STATUS.PENDING_VERIFICATION, ITFB_STATUS.READY_FOR_RAMIS),
    true
  );
  assert.equal(
    canTransition(
      ITFB_STATUS.CORRECTION_REQUIRED,
      ITFB_STATUS.PENDING_VERIFICATION
    ),
    true
  );
  assert.equal(
    canTransition(
      ITFB_STATUS.READY_FOR_RAMIS,
      ITFB_STATUS.SUBMITTED_TO_RAMIS
    ),
    true
  );
  assert.equal(
    canTransition(ITFB_STATUS.SUBMITTED_TO_RAMIS, ITFB_STATUS.COMPLETED),
    true
  );
});

test('disallowed ITFB workflow transitions throw', () => {
  assert.equal(canTransition(ITFB_STATUS.DRAFT, ITFB_STATUS.COMPLETED), false);
  assert.equal(
    canTransition(ITFB_STATUS.DRAFT, ITFB_STATUS.READY_FOR_RAMIS),
    false
  );
  assert.equal(
    canTransition(ITFB_STATUS.COMPLETED, ITFB_STATUS.DRAFT),
    false
  );
  assert.throws(
    () => assertValidTransition(ITFB_STATUS.DRAFT, ITFB_STATUS.SUBMITTED_TO_RAMIS),
    /Invalid ITFB workflow transition/
  );
});

test('edit, delete, and payment permissions match workflow rules', () => {
  assert.equal(isEditableStatus(ITFB_STATUS.DRAFT), true);
  assert.equal(isEditableStatus(ITFB_STATUS.CORRECTION_REQUIRED), true);
  assert.equal(isEditableStatus(ITFB_STATUS.PENDING_VERIFICATION), false);
  assert.equal(isEditableStatus(ITFB_STATUS.COMPLETED), false);

  assert.equal(isDeletableStatus(ITFB_STATUS.DRAFT), true);
  assert.equal(isDeletableStatus(ITFB_STATUS.CORRECTION_REQUIRED), false);
  assert.equal(isDeletableStatus(ITFB_STATUS.PENDING_VERIFICATION), false);

  assert.equal(isPaymentEditableStatus(ITFB_STATUS.READY_FOR_RAMIS), true);
  assert.equal(isPaymentEditableStatus(ITFB_STATUS.COMPLETED), false);
});
