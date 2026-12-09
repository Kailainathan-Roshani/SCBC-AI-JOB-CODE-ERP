import test from 'node:test';
import assert from 'node:assert/strict';
import { buildF03ExportRows } from '../utils/f03Export.js';
import { F03_STATUSES } from '../utils/f03Constants.js';
import {
  emptyDirector,
  normalizeRegNumber,
  regNumberKey,
  validateCompanyDetails,
  validateDirectors,
  validateF03UploadFile,
  validatePayment,
  validatePriorApproval,
  validateProposedNames,
  validateSpecialResolution,
  validateStatusTransition,
} from '../utils/f03Validation.js';

function completeSampleApp() {
  return {
    applicationId: 'F03-2026-ABC123',
    currentStatus: 'Submitted to ROC',
    companyDetails: {
      companyName: 'Alpha Holdings (Pvt) Ltd',
      registrationNumber: 'PV 00123456',
      dateOfIncorporation: '2020-05-10',
      registeredOfficeAddress: '10 Galle Road, Colombo 03',
      secretaryEmail: 'sec@alpha.lk',
      secretaryContactNumber: '+94 11 234 5678',
      assignedStaff: 'Kasun',
    },
    proposedNames: {
      proposedName1: 'Alpha Apex (Pvt) Ltd',
      proposedName2: 'Alpha Ventures (Pvt) Ltd',
      proposedName3: '',
    },
    priorApproval: {
      priorApprovalRequired: 'Yes',
      priorApprovalStatus: 'Prior approval received',
      priorApprovalRefNumber: 'PA-9981',
      priorApprovalDate: '2026-04-01',
      approvedProposedName: 'Alpha Apex (Pvt) Ltd',
    },
    specialResolution: {
      specialResolutionPassed: 'Yes',
      resolutionDate: '2026-04-15',
    },
    directors: [
      { ...emptyDirector(), directorName: 'Nimal Perera', nicOrPassport: '198812345678', email: 'nimal@alpha.lk' },
      { ...emptyDirector(), directorName: 'Kamal Silva', nicOrPassport: '851234567V', contactNumber: '+94 77 123 4567' },
    ],
    rocSubmission: {
      submittedToRoc: 'Yes',
      rocSubmissionDate: '2026-04-20',
      rocReferenceNumber: 'ROC-F03-771',
    },
    paymentDetails: {
      paymentRequired: 'Yes',
      paymentStatus: 'Paid',
      paymentAmount: '15000.00',
      paymentDate: '2026-04-19',
    },
    approvalDetails: {
      approvalStatus: 'Approved',
      approvalDate: '2026-05-02',
      approvedCompanyName: 'Alpha Apex (Pvt) Ltd',
      publicNoticeRequired: 'No',
    },
  };
}

test('All 9 workflow statuses are defined in exact sequence', () => {
  assert.deepEqual(F03_STATUSES, [
    'Draft',
    'Awaiting ROC Prior Approval',
    'Prior Approval Received',
    'Special Resolution Passed',
    'Submitted to ROC',
    'Resubmission Required',
    'Approved',
    'Rejected',
    'Completed',
  ]);
});

test('Registration number normalization and duplicate key generation are deterministic', () => {
  assert.equal(normalizeRegNumber('  pv   00123456 '), 'PV 00123456');
  assert.equal(regNumberKey('pv 00123456'), 'PV_00123456');
});

test('Company validation allows incomplete drafts with name/regNo but enforces address/valid contact', () => {
  const draftErrs = validateCompanyDetails(
    { companyName: 'Test Co', registrationNumber: 'PV 100' },
    { isDraft: true }
  );
  assert.deepEqual(draftErrs, {});

  const fullErrs = validateCompanyDetails(
    { companyName: 'Test Co', registrationNumber: 'PV 100', secretaryEmail: 'bad-email' },
    { isDraft: false }
  );
  assert.ok(fullErrs.registeredOfficeAddress);
  assert.ok(fullErrs.secretaryEmail);
});

test('Proposed names allow 1 to 3 names, reject duplicates, and allow empty on draft', () => {
  assert.deepEqual(validateProposedNames({ proposedName1: 'New Co (Pvt) Ltd' }, { isDraft: false }), {});
  const dupErrs = validateProposedNames(
    { proposedName1: 'Same Name', proposedName2: 'same name' },
    { isDraft: false }
  );
  assert.ok(dupErrs.proposedName2);
});

test('Prior approval cannot be marked received without reference/date and approved proposed name', () => {
  const errs = validatePriorApproval({
    priorApprovalRequired: 'Yes',
    priorApprovalStatus: 'Prior approval received',
  });
  assert.ok(errs.priorApprovalRefNumber);
  assert.ok(errs.approvedProposedName);
});

test('Special resolution requires resolutionDate when passed is Yes', () => {
  const errs = validateSpecialResolution({ specialResolutionPassed: 'Yes', resolutionDate: '' }, [], { isDraft: true });
  assert.ok(errs.resolutionDate);
});

test('Multiple directors validation checks each director without losing entries', () => {
  const errs = validateDirectors([
    { ...emptyDirector(), directorName: 'A', nicOrPassport: '123456789V' },
    { ...emptyDirector(), directorName: '', nicOrPassport: '' },
  ], { isDraft: false });
  assert.ok(errs['directors.1.directorName']);
  assert.ok(errs['directors.1.nicOrPassport']);
  assert.equal(errs['directors.0.directorName'], undefined);
});

test('Payment validation rejects negative or invalid amounts', () => {
  assert.ok(validatePayment({ paymentAmount: '-500' }).paymentAmount);
  assert.ok(validatePayment({ paymentAmount: 'abc' }).paymentAmount);
  assert.deepEqual(validatePayment({ paymentRequired: 'Yes', paymentStatus: 'Paid', paymentAmount: '5000', paymentDate: '2026-05-01' }), {});
});

test('Workflow transition enforces permissions, mandatory remarks on rejection/resubmission, and required docs', () => {
  const app = completeSampleApp();
  const docs = [
    { category: 'Special Resolution' },
    { category: 'Form 03' },
    { category: 'New Company Certificate' },
  ];

  // Staff cannot approve
  const staffApprove = validateStatusTransition('Submitted to ROC', 'Approved', {
    app,
    docs,
    role: 'staff',
  });
  assert.equal(staffApprove.valid, false);

  // Rejection requires remark
  const rejectNoRemark = validateStatusTransition('Submitted to ROC', 'Rejected', {
    app,
    docs,
    remark: '',
    role: 'admin',
  });
  assert.equal(rejectNoRemark.valid, false);
  assert.ok(rejectNoRemark.errors.remark);

  // Admin can approve with valid data
  const adminApprove = validateStatusTransition('Submitted to ROC', 'Approved', {
    app,
    docs,
    role: 'admin',
  });
  assert.equal(adminApprove.valid, true);

  // Completion requires New Company Certificate
  const missingCert = validateStatusTransition('Approved', 'Completed', {
    app: { ...app, currentStatus: 'Approved' },
    docs: [{ category: 'Special Resolution' }, { category: 'Form 03' }],
    role: 'admin',
  });
  assert.equal(missingCert.valid, false);
  assert.ok(missingCert.errors.newCertDoc);
});

test('Document upload validation restricts MIME types and max size', () => {
  assert.equal(validateF03UploadFile({ type: 'application/pdf', size: 1024 }).valid, true);
  assert.equal(validateF03UploadFile({ type: 'application/x-msdownload', size: 1024 }).valid, false);
  assert.equal(validateF03UploadFile({ type: 'image/png', size: 6 * 1024 * 1024 }).valid, false);
});

test('Excel export row builder outputs all required F03 columns', () => {
  const rows = buildF03ExportRows([completeSampleApp()]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['Application ID'], 'F03-2026-ABC123');
  assert.equal(rows[0]['Registration Number'], 'PV 00123456');
  assert.equal(rows[0]['Company Name'], 'Alpha Holdings (Pvt) Ltd');
  assert.equal(rows[0]['Proposed Company Name'], 'Alpha Apex (Pvt) Ltd | Alpha Ventures (Pvt) Ltd');
  assert.equal(rows[0]['ROC Submission Date'], '2026-04-20');
  assert.equal(rows[0]['Approval Date'], '2026-05-02');
});
