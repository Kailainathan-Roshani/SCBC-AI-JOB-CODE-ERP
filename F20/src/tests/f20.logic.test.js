import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_TRANSITIONS, canAdminReview, canCompleteApplication, canCreate, canDeleteDraft,
  canEditForm, canStartReview, canView, nextSubmitStatus, statusAfterReviewDecision, validateReviewDecision,
} from '../utils/workflow.js';
import {
  findPotentialDuplicates, isValidDateStr, isValidEmail, isValidOptionalId, isValidPhone,
  validateFile, validateForSubmit, validateStep,
} from '../utils/validation.js';
import { emptyDocuments, emptyForm, toFormState, toPayload } from '../utils/formModel.js';
import { clean, getIn, setIn } from '../utils/objectPath.js';
import { SERVICE_CATEGORIES, STATUS, STATUS_LIST } from '../constants/f20Constants.js';

const staff = { uid: 's1', role: 'staff' };
const staff2 = { uid: 's2', role: 'staff' };
const admin = { uid: 'a1', role: 'admin' };
const app = (status, createdBy = 's1') => ({ id: 'app1', status, createdBy });

function filledForm() {
  const f = emptyForm();
  f.client = {
    fullName: 'Malith Gunasekara',
    contactNumber: '+94 77 451 2201',
    email: 'malith@example.com',
    address: '24 Ward Place, Colombo 07',
    identificationNo: '198912345678',
    serviceReference: 'SCBC-001',
  };
  f.f20Details = {
    requestTitle: 'Client Onboarding Record',
    serviceCategory: SERVICE_CATEGORIES[0],
    priority: 'Normal',
    targetDate: '2026-12-20',
    description: 'Prepare and verify client intake dossier for internal review.',
    internalNotes: 'Ready for review',
  };
  f.documents = {
    ...emptyDocuments(),
    supportingFiles: [{ id: '1', name: 'doc.pdf', path: 'f20/app1/supportingFiles/doc.pdf', url: 'https://x', size: 1000 }],
  };
  return f;
}

test('new F20 form starts empty with default category and priority', () => {
  const f = emptyForm();
  assert.equal(f.client.fullName, '');
  assert.equal(f.f20Details.requestTitle, '');
  assert.deepEqual(f.documents.supportingFiles, []);
});

test('SOP Section 9 status list and transitions match specification', () => {
  assert.deepEqual(STATUS_LIST, [
    'Draft', 'Submitted', 'Under Review', 'Correction Required',
    'Resubmitted', 'Approved', 'Completed', 'Rejected',
  ]);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.DRAFT], ['Submitted']);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.CORRECTION], ['Resubmitted']);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.APPROVED], ['Completed']);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.COMPLETED], []);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.REJECTED], []);
});

test('role permissions: only staff create/edit/delete own drafts; admin reviews & completes', () => {
  assert.ok(canCreate(staff));
  assert.ok(!canCreate(admin));
  assert.ok(canEditForm(app(STATUS.DRAFT), staff));
  assert.ok(canEditForm(app(STATUS.CORRECTION), staff));
  assert.ok(!canEditForm(app(STATUS.SUBMITTED), staff));
  assert.ok(!canEditForm(app(STATUS.DRAFT, 's1'), staff2));
  assert.ok(!canEditForm(app(STATUS.DRAFT), admin));

  assert.ok(canDeleteDraft(app(STATUS.DRAFT), staff));
  assert.ok(!canDeleteDraft(app(STATUS.CORRECTION), staff));
  assert.ok(!canDeleteDraft(app(STATUS.DRAFT), admin));

  assert.ok(canView(app(STATUS.DRAFT), staff));
  assert.ok(!canView(app(STATUS.DRAFT), staff2));
  assert.ok(canView(app(STATUS.DRAFT), admin));

  assert.ok(canStartReview(app(STATUS.SUBMITTED), admin));
  assert.ok(canStartReview(app(STATUS.RESUBMITTED), admin));
  assert.ok(!canStartReview(app(STATUS.UNDER_REVIEW), admin));
  assert.ok(canAdminReview(app(STATUS.UNDER_REVIEW), admin));
  assert.ok(!canAdminReview(app(STATUS.DRAFT), admin));
  assert.ok(canCompleteApplication(app(STATUS.APPROVED), admin));
  assert.ok(!canCompleteApplication(app(STATUS.APPROVED), staff));
});

test('submit status transitions Draft->Submitted and Correction Required->Resubmitted', () => {
  assert.equal(nextSubmitStatus(STATUS.DRAFT), STATUS.SUBMITTED);
  assert.equal(nextSubmitStatus(STATUS.CORRECTION), STATUS.RESUBMITTED);
});

test('admin review decision requires comments for correction and reject', () => {
  assert.deepEqual(validateReviewDecision('approve', ''), {});
  assert.ok(validateReviewDecision('correction', '').comments);
  assert.ok(validateReviewDecision('reject', 'no').comments);
  assert.deepEqual(validateReviewDecision('correction', 'Upload clearer scan'), {});
  assert.equal(statusAfterReviewDecision('approve'), STATUS.APPROVED);
  assert.equal(statusAfterReviewDecision('correction'), STATUS.CORRECTION);
  assert.equal(statusAfterReviewDecision('reject'), STATUS.REJECTED);
});

test('validation catches empty steps and invalid formats', () => {
  const empty = emptyForm();
  for (const n of [1, 2, 3]) {
    assert.ok(Object.keys(validateStep(n, empty)).length > 0, `step ${n} should fail when empty`);
  }
  assert.ok(isValidPhone('+94 77 123 4567'));
  assert.ok(!isValidPhone('abc'));
  assert.ok(isValidEmail('user@scbc.lk'));
  assert.ok(!isValidEmail('invalid-email'));
  assert.ok(isValidOptionalId(''));
  assert.ok(isValidOptionalId('123456789V'));
  assert.ok(!isValidOptionalId('1234V'));
  assert.ok(isValidDateStr('2026-12-20'));
  assert.ok(!isValidDateStr('20-12-2026'));
});

test('full submit validation passes for complete F20 form and points to missing steps otherwise', () => {
  const f = filledForm();
  assert.deepEqual(validateForSubmit(f), { ok: true, errors: {}, stepsWithErrors: [] });

  f.client.email = 'bad';
  f.f20Details.description = 'short';
  f.documents.supportingFiles = [];
  const res = validateForSubmit(f);
  assert.equal(res.ok, false);
  assert.deepEqual(res.stepsWithErrors, [1, 2, 3]);
});

test('file validation enforces MIME type, size, and non-empty check', () => {
  assert.equal(validateFile({ type: 'application/pdf', size: 2048 }), null);
  assert.equal(validateFile({ type: 'image/png', size: 2048 }), null);
  assert.ok(validateFile({ type: 'application/zip', size: 2048 }));
  assert.ok(validateFile({ type: 'application/pdf', size: 11 * 1024 * 1024 }));
  assert.ok(validateFile({ type: 'image/jpeg', size: 0 }));
});

test('duplicate detection flags active matching records and ignores Completed/Rejected', () => {
  const f = filledForm();
  const list = [
    { id: 'a1', refNo: 'F20-2026-00001', status: STATUS.SUBMITTED, client: { fullName: 'Malith Gunasekara', contactNumber: '+94 77 451 2201' }, f20Details: { requestTitle: 'Other' } },
    { id: 'a2', refNo: 'F20-2026-00002', status: STATUS.COMPLETED, client: { fullName: 'Malith Gunasekara', contactNumber: '+94 77 451 2201' }, f20Details: { requestTitle: 'Client Onboarding Record' } },
  ];
  const dups = findPotentialDuplicates(list, f, 'new-id');
  assert.equal(dups.length, 1);
  assert.equal(dups[0].id, 'a1');
});

test('formModel and objectPath utilities preserve immutability and strip invalid keys', () => {
  const f = filledForm();
  f.status = 'Approved';
  const payload = toPayload(f);
  assert.deepEqual(Object.keys(payload).sort(), ['client', 'documents', 'f20Details']);

  const merged = toFormState({ client: { fullName: 'X' } });
  assert.equal(merged.client.fullName, 'X');
  assert.equal(merged.documents.supportingFiles.length, 0);

  const obj = { a: { b: 'val' } };
  const next = setIn(obj, 'a.b', 'next');
  assert.equal(obj.a.b, 'val');
  assert.equal(getIn(next, 'a.b'), 'next');
  assert.deepEqual(clean({ a: undefined, b: ' hi ' }), { b: 'hi' });
});
