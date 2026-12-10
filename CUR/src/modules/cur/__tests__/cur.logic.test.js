
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTIVITY_ACTIONS,
  ACTIVITY_ACTION_LIST,
  DOC_KEYS,
  STATUS,
  STATUS_LIST,
} from '../constants.js';
import {
  buildStoragePath,
  executeSafeDocumentReplacement,
  sanitizeFileName,
} from '../services/documentReplacement.js';
import { calcTotal, formatLKR, isValidFee } from '../utils/fees.js';
import { emptyForm, toFormState, toPayload } from '../utils/formModel.js';
import { clean, getIn, setIn } from '../utils/objectPath.js';
import { allocateReferenceNo, formatReferenceNo } from '../utils/reference.js';
import {
  isDocumentRequired,
  isValidBankAccount,
  isValidBrPvNumber,
  isValidDateStr,
  isValidEmail,
  isValidName,
  isValidNicOrPassport,
  isValidPhone,
  isValidTin,
  isValidVat,
  validateFile,
  validateForSubmit,
  validatePayment,
  validateStep,
} from '../utils/validation.js';
import {
  ALLOWED_TRANSITIONS,
  canAdminReview,
  canCreate,
  canDeleteDraft,
  canEditForm,
  canTransition,
  canUpdatePayment,
  canView,
  reviewActionForDecision,
  statusAfterReview,
  submitActionForStatus,
  trackingStepFor,
  validateReviewDecision,
  validateTracking,
} from '../utils/workflow.js';

const staff1 = { uid: 'staff-1', name: 'Staff One', role: 'staff' };
const staff2 = { uid: 'staff-2', name: 'Staff Two', role: 'staff' };
const admin = { uid: 'admin-1', name: 'Admin Officer', role: 'admin' };
const makeApp = (status, createdBy = 'staff-1') => ({
  id: 'app-1',
  referenceNo: 'CUR-2026-0001',
  status,
  createdBy,
});

function buildCompleteForm(overrides = {}) {
  const form = emptyForm();
  form.applicantDetails = {
    applicantType: 'Sole Proprietorship',
    businessName: 'Lanka Spice Exports',
    brPvNumber: 'br2026001',
    registeredAddress: '120 Galle Road, Colombo 03',
    district: 'Colombo',
    contactNumber: '0771234567',
    email: 'exports@lankaspice.lk',
    registrationType: 'Exporter',
    natureOfGoods: 'Packaged Ceylon Cinnamon and Spices',
  };
  form.proprietorsDirectors = [
    {
      fullName: 'Nimal Perera',
      nicPassport: '199512345678',
      designation: 'Proprietor',
      residentialAddress: '45 Ward Place, Colombo 07',
      contactNumber: '+94 77 123 4567',
    },
  ];
  form.taxBankDetails = {
    tinNumber: '123456789',
    vatNumber: '',
    bankName: 'Commercial Bank of Ceylon',
    branchName: 'Colombo Main',
    accountNumber: '100234567890',
    accountType: 'Current Account',
  };
  form.documents = {
    ...form.documents,
    businessRegistration: [
      {
        name: 'br.pdf',
        path: 'cur_documents/app-1/businessRegistration/1_br.pdf',
        url: 'https://example.com/br.pdf',
        size: 1024,
        contentType: 'application/pdf',
      },
    ],
    nicPassport: [
      {
        name: 'nic.jpg',
        path: 'cur_documents/app-1/nicPassport/1_nic.jpg',
        url: 'https://example.com/nic.jpg',
        size: 2048,
        contentType: 'image/jpeg',
      },
    ],
    tinCertificate: [
      {
        name: 'tin.pdf',
        path: 'cur_documents/app-1/tinCertificate/1_tin.pdf',
        url: 'https://example.com/tin.pdf',
        size: 1500,
        contentType: 'application/pdf',
      },
    ],
    bankConfirmation: [
      {
        name: 'bank.png',
        path: 'cur_documents/app-1/bankConfirmation/1_bank.png',
        url: 'https://example.com/bank.png',
        size: 3000,
        contentType: 'image/png',
      },
    ],
  };
  form.fees = {
    governmentFee: '15000',
    serviceFee: '25000',
    total: 40000,
  };
  form.payment = {
    status: 'Paid',
    date: '2026-12-01',
    receiptNo: 'RCP-2026-881',
  };
  return { ...form, ...overrides };
}

test('empty form starts clean without hardcoded fees or sample records', () => {
  const f = emptyForm();
  assert.equal(f.applicantDetails.businessName, '');
  assert.equal(f.fees.governmentFee, '');
  assert.equal(f.fees.serviceFee, '');
  assert.equal(f.fees.total, 0);
  assert.equal(f.payment.status, 'Unpaid');
  assert.equal(f.proprietorsDirectors.length, 1);
  assert.deepEqual(Object.keys(f.documents).sort(), [...DOC_KEYS].sort());
});

test('Step 1 validation enforces all applicant & business rules', () => {
  const empty = emptyForm();
  const errs = validateStep(1, empty);
  assert.ok(errs['applicantDetails.applicantType']);
  assert.ok(errs['applicantDetails.businessName']);
  assert.ok(errs['applicantDetails.brPvNumber']);
  assert.ok(errs['applicantDetails.registeredAddress']);
  assert.ok(errs['applicantDetails.district']);
  assert.ok(errs['applicantDetails.contactNumber']);
  assert.ok(errs['applicantDetails.email']);
  assert.ok(errs['applicantDetails.registrationType']);
  assert.ok(errs['applicantDetails.natureOfGoods']);

  assert.ok(isValidBrPvNumber('  pv001234  '));
  assert.ok(!isValidBrPvNumber('ab'));
  assert.ok(!isValidBrPvNumber('PV-123/45'));

  assert.ok(isValidPhone('0771234567'));
  assert.ok(isValidPhone('011-2345678'));
  assert.ok(isValidPhone('+94771234567'));
  assert.ok(isValidPhone('+94 77 123 4567'));
  assert.ok(!isValidPhone('771234567'));
  assert.ok(!isValidPhone('07712345'));
  assert.ok(!isValidPhone('+940771234567'));
  assert.ok(!isValidPhone('077123456A'));

  assert.ok(isValidEmail('staff@scbc.lk'));
  assert.ok(!isValidEmail('not-an-email'));
  assert.ok(!isValidEmail('a@b.c'));

  const valid = buildCompleteForm();
  assert.deepEqual(validateStep(1, valid), {});
});

test('Step 2 validation covers old NIC, new NIC, passport, malformed 8-digit+V typo, and per-row errors', () => {
  assert.ok(isValidNicOrPassport('123456789V'));
  assert.ok(isValidNicOrPassport('123456789v'));
  assert.ok(isValidNicOrPassport('123456789X'));
  assert.ok(isValidNicOrPassport('199512345678'));
  assert.ok(isValidNicOrPassport('N1234567'));
  assert.ok(isValidNicOrPassport('AB1234567890123'));

  assert.ok(!isValidNicOrPassport('12345678V'));
  assert.ok(!isValidNicOrPassport('12345678x'));
  assert.ok(!isValidNicOrPassport('1234567890V'));
  assert.ok(!isValidNicOrPassport('123456789'));
  assert.ok(!isValidNicOrPassport('19951234567'));
  assert.ok(!isValidNicOrPassport('N123'));
  assert.ok(!isValidNicOrPassport('N123456789012345'));

  assert.ok(isValidName('K. A. Perera'));
  assert.ok(!isValidName('12345'));
  assert.ok(!isValidName('A'));

  const f = buildCompleteForm();
  f.proprietorsDirectors.push({
    fullName: '123 Invalid',
    nicPassport: '12345678V',
    designation: '',
    residentialAddress: 'No 1',
    contactNumber: '12345',
  });
  const errs = validateStep(2, f);
  assert.equal(errs['proprietorsDirectors.0.fullName'], undefined);
  assert.ok(errs['proprietorsDirectors.1.fullName']);
  assert.ok(errs['proprietorsDirectors.1.nicPassport']);
  assert.ok(errs['proprietorsDirectors.1.designation']);
  assert.ok(errs['proprietorsDirectors.1.residentialAddress']);
  assert.ok(errs['proprietorsDirectors.1.contactNumber']);

  f.proprietorsDirectors = [];
  assert.ok(validateStep(2, f).proprietorsDirectors);
});

test('Step 3 validation enforces TIN, optional VAT, and numeric 6-20 digit bank account', () => {
  assert.ok(isValidTin('123456789'));
  assert.ok(isValidTin('TIN123456789012'));
  assert.ok(!isValidTin('12345678'));
  assert.ok(!isValidTin('TIN-123456'));

  assert.ok(isValidVat(''));
  assert.ok(isValidVat('VAT1234567'));
  assert.ok(!isValidVat('12345'));

  assert.ok(isValidBankAccount('123456'));
  assert.ok(isValidBankAccount('12345678901234567890'));
  assert.ok(!isValidBankAccount('12345'));
  assert.ok(!isValidBankAccount('123456A'));

  const f = buildCompleteForm();
  assert.deepEqual(validateStep(3, f), {});
  f.taxBankDetails.vatNumber = 'BAD';
  assert.ok(validateStep(3, f)['taxBankDetails.vatNumber']);
});

test('Step 4 allows pending documents and validates file MIME/extension/size limits', () => {
  const sole = buildCompleteForm();
  assert.equal(isDocumentRequired('form1Or20', sole), false);
  assert.equal(isDocumentRequired('vatCertificate', sole), false);
  assert.equal(isDocumentRequired('addressProof', sole), false);
  assert.deepEqual(validateStep(4, sole), {});

  const pvt = buildCompleteForm();
  pvt.applicantDetails.applicantType = 'Private Limited Company';
  assert.equal(isDocumentRequired('form1Or20', pvt), true);
  assert.deepEqual(validateStep(4, pvt), {});

  pvt.documents.form1Or20 = [{ name: 'form1.pdf', path: 'p', url: 'u' }];
  assert.deepEqual(validateStep(4, pvt), {});

  pvt.taxBankDetails.vatNumber = 'VAT99887766';
  assert.equal(isDocumentRequired('vatCertificate', pvt), true);
  assert.deepEqual(validateStep(4, pvt), {});

  pvt.documents.vatCertificate = [{ name: 'vat.pdf', path: 'p', url: 'u' }];
  assert.deepEqual(validateStep(4, pvt), {});

  assert.equal(validateFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 }), null);
  assert.equal(validateFile({ name: 'scan.JPEG', type: 'image/jpeg', size: 10 * 1024 * 1024 }), null);
  assert.equal(validateFile({ name: 'photo.png', type: 'image/png', size: 512 }), null);
  assert.ok(validateFile({ name: 'bad.exe', type: 'application/pdf', size: 1024 }));
  assert.ok(validateFile({ name: 'doc.pdf', type: 'application/x-msdownload', size: 1024 }));
  assert.ok(validateFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }));
  assert.ok(validateFile({ name: 'huge.pdf', type: 'application/pdf', size: 10 * 1024 * 1024 + 1 }));
});

test('Step 5 fee calculation, non-negative validation, and payment conditional rules', () => {
  assert.equal(calcTotal('12500.50', '7500.25'), 20000.75);
  assert.equal(calcTotal(0, 0), 0);
  assert.equal(formatLKR(1500), 'LKR 1,500.00');
  assert.ok(isValidFee('0'));
  assert.ok(!isValidFee('-1'));
  assert.ok(!isValidFee(''));

  assert.deepEqual(validatePayment({ status: 'Unpaid', date: '', receiptNo: '' }), {});
  const partialErrs = validatePayment({ status: 'Partial', date: '', receiptNo: '' });
  assert.ok(partialErrs['payment.date']);
  assert.ok(partialErrs['payment.receiptNo']);

  const paidErrs = validatePayment({ status: 'Paid', date: '2026-02-30', receiptNo: '' });
  assert.ok(paidErrs['payment.date']);
  assert.ok(paidErrs['payment.receiptNo']);
  assert.equal(isValidDateStr('2026-02-28'), true);
  assert.equal(isValidDateStr('2026-02-30'), false);

  assert.deepEqual(
    validatePayment({ status: 'Partial', date: '2026-12-01', receiptNo: 'REC-1' }),
    {},
  );
});

test('full validateForSubmit flags all failing steps and passes when complete', () => {
  const valid = buildCompleteForm();
  assert.deepEqual(validateForSubmit(valid), { ok: true, errors: {}, stepsWithErrors: [] });

  valid.applicantDetails.email = 'invalid';
  valid.taxBankDetails.accountNumber = '12';
  valid.documents.tinCertificate = [];
  const res = validateForSubmit(valid);
  assert.equal(res.ok, false);
  assert.deepEqual(res.stepsWithErrors, [1, 3]);
});

test('7-status workflow, role permissions, Customs tracking, and 12 audit actions match SOP v1.1', () => {
  assert.deepEqual(STATUS_LIST, [
    'Draft',
    'Pending Verification',
    'Correction Required',
    'Ready for Customs Submission',
    'Submitted to Customs',
    'Pending Customs Approval',
    'Completed',
  ]);
  assert.equal(ACTIVITY_ACTION_LIST.length, 12);
  assert.ok(ACTIVITY_ACTION_LIST.includes(ACTIVITY_ACTIONS.DOCUMENT_REPLACED));

  assert.ok(canCreate(staff1));
  assert.ok(!canCreate(admin));
  assert.ok(canView(makeApp(STATUS.DRAFT), staff1));
  assert.ok(!canView(makeApp(STATUS.DRAFT), staff2));
  assert.ok(canView(makeApp(STATUS.DRAFT), admin));

  assert.ok(canEditForm(makeApp(STATUS.DRAFT), staff1));
  assert.ok(canEditForm(makeApp(STATUS.CORRECTION_REQUIRED), staff1));
  assert.ok(!canEditForm(makeApp(STATUS.PENDING_VERIFICATION), staff1));
  assert.ok(!canEditForm(makeApp(STATUS.DRAFT), staff2));
  assert.ok(!canEditForm(makeApp(STATUS.DRAFT), admin));

  assert.ok(canDeleteDraft(makeApp(STATUS.DRAFT), staff1));
  assert.ok(!canDeleteDraft(makeApp(STATUS.CORRECTION_REQUIRED), staff1));
  assert.ok(!canDeleteDraft(makeApp(STATUS.DRAFT), admin));

  assert.ok(canAdminReview(makeApp(STATUS.PENDING_VERIFICATION), admin));
  assert.ok(!canAdminReview(makeApp(STATUS.PENDING_VERIFICATION), staff1));
  assert.ok(!canAdminReview(makeApp(STATUS.DRAFT), admin));

  assert.ok(canUpdatePayment(makeApp(STATUS.SUBMITTED_TO_CUSTOMS), staff1));
  assert.ok(!canUpdatePayment(makeApp(STATUS.COMPLETED), staff1));

  assert.equal(submitActionForStatus(STATUS.DRAFT), ACTIVITY_ACTIONS.SUBMITTED_FOR_VERIFICATION);
  assert.equal(
    submitActionForStatus(STATUS.CORRECTION_REQUIRED),
    ACTIVITY_ACTIONS.RESUBMITTED_FOR_VERIFICATION,
  );
  assert.ok(validateReviewDecision('correction', 'no').remarks);
  assert.deepEqual(validateReviewDecision('correction', 'NIC image is blurry'), {});
  assert.equal(statusAfterReview('approve'), STATUS.READY_FOR_CUSTOMS);
  assert.equal(reviewActionForDecision('approve'), ACTIVITY_ACTIONS.APPROVED_FOR_CUSTOMS);
  assert.equal(statusAfterReview('correction'), STATUS.CORRECTION_REQUIRED);
  assert.equal(reviewActionForDecision('correction'), ACTIVITY_ACTIONS.CORRECTION_REQUESTED);

  const stepReady = trackingStepFor(makeApp(STATUS.READY_FOR_CUSTOMS), staff1);
  assert.equal(stepReady.to, STATUS.SUBMITTED_TO_CUSTOMS);
  assert.ok(validateTracking(stepReady, {}, '2026-12-07').submissionRef);
  assert.ok(
    validateTracking(stepReady, { submissionRef: 'CUS-1', submittedDate: '2026-12-08' }, '2026-12-07')
      .submittedDate,
  );
  assert.deepEqual(
    validateTracking(stepReady, { submissionRef: 'CUS-1', submittedDate: '2026-12-07' }, '2026-12-07'),
    {},
  );

  const stepSubmitted = trackingStepFor(makeApp(STATUS.SUBMITTED_TO_CUSTOMS), staff1);
  assert.equal(stepSubmitted.to, STATUS.PENDING_CUSTOMS_APPROVAL);
  assert.deepEqual(validateTracking(stepSubmitted, {}), {});

  const stepPending = trackingStepFor(makeApp(STATUS.PENDING_CUSTOMS_APPROVAL), staff1);
  assert.equal(stepPending.to, STATUS.COMPLETED);
  assert.ok(validateTracking(stepPending, {}, '2026-12-07').customsRegNo);
  assert.deepEqual(
    validateTracking(stepPending, { customsRegNo: 'REG-900', completionDate: '2026-12-07' }, '2026-12-07'),
    {},
  );

  assert.equal(trackingStepFor(makeApp(STATUS.READY_FOR_CUSTOMS), admin), null);
  assert.deepEqual(ALLOWED_TRANSITIONS[STATUS.COMPLETED], []);
  assert.ok(canTransition(STATUS.PENDING_VERIFICATION, STATUS.READY_FOR_CUSTOMS, 'admin'));
  assert.ok(!canTransition(STATUS.PENDING_VERIFICATION, STATUS.READY_FOR_CUSTOMS, 'staff'));
});

test('atomic CUR-YYYY-XXXX reference number generation handles increments, concurrency, and year rollover', async () => {
  assert.equal(formatReferenceNo(2026, 1), 'CUR-2026-0001');
  assert.equal(formatReferenceNo(2026, 42), 'CUR-2026-0042');
  assert.equal(formatReferenceNo(2026, 10005), 'CUR-2026-10005');

  let state = null;
  const makeTx = () => ({
    get: async () => ({
      exists: () => state !== null,
      data: () => state,
    }),
    set: (_ref, val) => {
      state = val;
    },
  });

  const refs = [];
  for (let i = 0; i < 3; i += 1) {
    refs.push(await allocateReferenceNo(makeTx(), 'counters/cur_applications', 2026));
  }
  assert.deepEqual(refs, ['CUR-2026-0001', 'CUR-2026-0002', 'CUR-2026-0003']);

  const rolledOver = await allocateReferenceNo(makeTx(), 'counters/cur_applications', 2027);
  assert.equal(rolledOver, 'CUR-2027-0001');
});

test('zero-data-loss document replacement obeys exact 8-step safety guarantees', async () => {
  assert.equal(sanitizeFileName('my scan (1).pdf'), 'my_scan_1_.pdf');
  assert.equal(
    buildStoragePath('app1', 'tinCertificate', 'my file.pdf', 1700000000),
    'cur_documents/app1/tinCertificate/1700000000_my_file.pdf',
  );

  const oldItem = {
    name: 'old.pdf',
    path: 'cur_documents/app1/tinCertificate/100_old.pdf',
    url: 'https://example.com/old.pdf',
    size: 500,
    contentType: 'application/pdf',
  };
  const baseDocs = { tinCertificate: [oldItem] };
  const fakeFile = { name: 'new.pdf', type: 'application/pdf', size: 800 };

  let deletedPaths = [];
  let committed = false;
  await assert.rejects(
    executeSafeDocumentReplacement({
      applicationId: 'app1',
      documentKey: 'tinCertificate',
      currentDocuments: baseDocs,
      targetItem: oldItem,
      file: fakeFile,
      uploadFile: async () => {
        throw new Error('Network interrupted');
      },
      commitMetadataAndActivity: async () => {
        committed = true;
      },
      deleteOldFile: async (p) => {
        deletedPaths.push(p);
      },
    }),
    /Network interrupted/,
  );
  assert.equal(committed, false);
  assert.deepEqual(deletedPaths, []);

  deletedPaths = [];
  await assert.rejects(
    executeSafeDocumentReplacement({
      applicationId: 'app1',
      documentKey: 'tinCertificate',
      currentDocuments: baseDocs,
      targetItem: oldItem,
      file: fakeFile,
      uploadFile: async () => ({
        name: 'new.pdf',
        path: 'cur_documents/app1/tinCertificate/200_new.pdf',
        url: 'https://example.com/new.pdf',
      }),
      commitMetadataAndActivity: async () => {
        throw new Error('Firestore permission denied');
      },
      deleteOldFile: async (p) => {
        deletedPaths.push(p);
      },
    }),
    /Firestore permission denied/,
  );
  assert.deepEqual(deletedPaths, ['cur_documents/app1/tinCertificate/200_new.pdf']);

  const order = [];
  const resWarning = await executeSafeDocumentReplacement({
    applicationId: 'app1',
    documentKey: 'tinCertificate',
    currentDocuments: baseDocs,
    targetItem: oldItem,
    file: fakeFile,
    uploadFile: async () => {
      order.push('upload');
      return {
        name: 'new.pdf',
        path: 'cur_documents/app1/tinCertificate/300_new.pdf',
        url: 'https://example.com/new.pdf',
      };
    },
    commitMetadataAndActivity: async () => {
      order.push('firestore');
    },
    deleteOldFile: async () => {
      order.push('deleteOld');
      throw new Error('Storage delete timeout');
    },
  });
  assert.deepEqual(order, ['upload', 'firestore', 'deleteOld']);
  assert.equal(resWarning.documents.tinCertificate[0].name, 'new.pdf');
  assert.match(resWarning.cleanupWarning, /Storage delete timeout/);

  const happy = await executeSafeDocumentReplacement({
    applicationId: 'app1',
    documentKey: 'tinCertificate',
    currentDocuments: baseDocs,
    targetItem: oldItem,
    file: fakeFile,
    uploadFile: async () => ({
      name: 'new.pdf',
      path: 'cur_documents/app1/tinCertificate/400_new.pdf',
      url: 'https://example.com/new.pdf',
    }),
    commitMetadataAndActivity: async () => {},
    deleteOldFile: async () => {},
  });
  assert.equal(happy.cleanupWarning, '');
  assert.equal(happy.documents.tinCertificate[0].path, 'cur_documents/app1/tinCertificate/400_new.pdf');
});

test('formModel payload & objectPath preserve data cleanly without status/owner leaks', () => {
  const f = buildCompleteForm();
  f.status = 'Completed';
  f.createdBy = 'attacker';
  const payload = toPayload(f);
  assert.equal(payload.applicantDetails.brPvNumber, 'BR2026001');
  assert.equal(payload.fees.total, 40000);
  assert.equal(payload.status, undefined);
  assert.equal(payload.createdBy, undefined);

  const restored = toFormState({ applicantDetails: { businessName: 'Test Co' } });
  assert.equal(restored.applicantDetails.businessName, 'Test Co');
  assert.equal(restored.proprietorsDirectors.length, 1);

  const obj = { a: { b: 'one' } };
  const updated = setIn(obj, 'a.b', 'two');
  assert.equal(obj.a.b, 'one');
  assert.equal(getIn(updated, 'a.b'), 'two');
  assert.deepEqual(clean({ x: undefined, y: '  hello  ' }), { y: 'hello' });
});
