// Run with Firebase Emulators: npm run test:rules
import test, { after, before, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'cur-rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

after(async () => env.cleanup());

const as = (uid) => env.authenticatedContext(uid).firestore();
const stamp = (uid) => ({ updatedAt: serverTimestamp(), updatedBy: uid });

const VALID_DOCS = {
  businessRegistration: [{ name: 'br.pdf', path: 'cur_documents/app1/businessRegistration/1_br.pdf', url: 'https://x/br' }],
  form1Or20: [],
  nicPassport: [{ name: 'nic.pdf', path: 'cur_documents/app1/nicPassport/1_nic.pdf', url: 'https://x/nic' }],
  tinCertificate: [{ name: 'tin.pdf', path: 'cur_documents/app1/tinCertificate/1_tin.pdf', url: 'https://x/tin' }],
  vatCertificate: [],
  bankConfirmation: [{ name: 'bank.pdf', path: 'cur_documents/app1/bankConfirmation/1_bank.pdf', url: 'https://x/bank' }],
  addressProof: [],
};

const baseApp = (extra = {}) => ({
  referenceNo: 'CUR-2026-0001',
  status: 'Draft',
  createdBy: 's1',
  createdByName: 'Staff One',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  updatedBy: 's1',
  applicantDetails: {
    applicantType: 'Sole Proprietorship',
    businessName: 'Lanka Spice Exports',
    brPvNumber: 'BR2026001',
    registeredAddress: '120 Galle Road, Colombo 03',
    district: 'Colombo',
    contactNumber: '0771234567',
    email: 'info@lankaspice.lk',
    registrationType: 'Exporter',
    natureOfGoods: 'Ceylon Cinnamon and Spices',
  },
  proprietorsDirectors: [
    {
      fullName: 'Nimal Perera',
      nicPassport: '198812345678',
      designation: 'Proprietor',
      residentialAddress: '45 Ward Place, Colombo 07',
      contactNumber: '0771234567',
    },
  ],
  taxBankDetails: {
    tinNumber: '123456789',
    vatNumber: '',
    bankName: 'Commercial Bank of Ceylon',
    branchName: 'Colombo Main',
    accountNumber: '100234567890',
    accountType: 'Current Account',
  },
  documents: VALID_DOCS,
  fees: { governmentFee: 15000, serviceFee: 25000, total: 40000 },
  payment: { status: 'Paid', date: '2026-12-01', receiptNo: 'REC-100' },
  ...extra,
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/s1'), { role: 'staff', active: true });
    await setDoc(doc(db, 'users/s2'), { role: 'staff', active: true });
    await setDoc(doc(db, 'users/a1'), { role: 'admin', active: true });
  });
});

const seed = (status, extra = {}) =>
  env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'cur_applications/app1'), baseApp({ status, ...extra })),
  );

test('unauthenticated users and inactive accounts are completely denied', async () => {
  await seed('Draft');
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/s1')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'cur_applications/app1')));

  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'users/s1'), { role: 'staff', active: false }),
  );
  await assertFails(getDoc(doc(as('s1'), 'cur_applications/app1')));

  // Missing active: true must also be denied for Staff access
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'users/s1'), { role: 'staff' }),
  );
  await assertFails(getDoc(doc(as('s1'), 'cur_applications/app1')));
});

test('staff read only own profile & applications; admin reads all; users cannot list or modify profiles', async () => {
  await seed('Draft');
  await assertSucceeds(getDoc(doc(as('s1'), 'users/s1')));
  await assertFails(getDoc(doc(as('s1'), 'users/s2')));
  await assertFails(getDocs(collection(as('s1'), 'users')));
  await assertFails(updateDoc(doc(as('s1'), 'users/s1'), { active: false }));

  await assertSucceeds(getDoc(doc(as('s1'), 'cur_applications/app1')));
  await assertFails(getDoc(doc(as('s2'), 'cur_applications/app1')));
  await assertSucceeds(getDoc(doc(as('a1'), 'cur_applications/app1')));

  await assertSucceeds(
    getDocs(query(collection(as('s1'), 'cur_applications'), where('createdBy', '==', 's1'))),
  );
  await assertFails(getDocs(collection(as('s1'), 'cur_applications')));
  await assertFails(updateDoc(doc(as('s1'), 'users/s1'), { role: 'admin' }));
});

test('staff can create Draft in own name with valid CUR-YYYY-XXXX ref; admin cannot create', async () => {
  const createPayload = (uid, extra = {}) => ({
    referenceNo: 'CUR-2026-0002',
    status: 'Draft',
    createdBy: uid,
    createdByName: 'Staff',
    createdAt: serverTimestamp(),
    ...stamp(uid),
    applicantDetails: baseApp().applicantDetails,
    proprietorsDirectors: baseApp().proprietorsDirectors,
    taxBankDetails: baseApp().taxBankDetails,
    documents: VALID_DOCS,
    fees: baseApp().fees,
    payment: baseApp().payment,
    ...extra,
  });

  await assertSucceeds(setDoc(doc(as('s1'), 'cur_applications/new1'), createPayload('s1')));
  await assertFails(setDoc(doc(as('s1'), 'cur_applications/new2'), createPayload('s2')));
  await assertFails(setDoc(doc(as('a1'), 'cur_applications/new3'), createPayload('a1')));
  await assertFails(
    setDoc(doc(as('s1'), 'cur_applications/new4'), createPayload('s1', { status: 'Completed' })),
  );
  await assertFails(
    setDoc(doc(as('s1'), 'cur_applications/new5'), createPayload('s1', { referenceNo: 'BAD-1' })),
  );
});

test('staff ownership, immutable fields, and conditional document checks on submit', async () => {
  await seed('Draft');

  // Cannot mutate owner or referenceNo
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), { createdBy: 's2', ...stamp('s1') }),
  );
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), { referenceNo: 'CUR-2026-9999', ...stamp('s1') }),
  );
  // Other staff cannot edit
  await assertFails(
    updateDoc(doc(as('s2'), 'cur_applications/app1'), {
      applicantDetails: { ...baseApp().applicantDetails, businessName: 'Hijack' },
      ...stamp('s2'),
    }),
  );

  // Private Limited Company missing Form 1/20 must fail submission
  await seed('Draft', {
    applicantDetails: { ...baseApp().applicantDetails, applicantType: 'Private Limited Company' },
  });
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Pending Verification',
      submittedAt: serverTimestamp(),
      ...stamp('s1'),
    }),
  );

  // VAT entered without VAT certificate must fail submission
  await seed('Draft', {
    taxBankDetails: { ...baseApp().taxBankDetails, vatNumber: 'VAT123456789' },
  });
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Pending Verification',
      submittedAt: serverTimestamp(),
      ...stamp('s1'),
    }),
  );

  // Valid Draft submits cleanly
  await seed('Draft');
  await assertSucceeds(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Pending Verification',
      submittedAt: serverTimestamp(),
      ...stamp('s1'),
    }),
  );

  // Staff locked out of editing while Pending Verification
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      applicantDetails: { ...baseApp().applicantDetails, businessName: 'Tamper' },
      ...stamp('s1'),
    }),
  );
});

test('full 7-status lifecycle, admin verification, customs tracking, and immutable cur_activity', async () => {
  await seed('Draft');

  // Staff submits with atomic cur_activity log
  const submitBatch = writeBatch(as('s1'));
  submitBatch.update(doc(as('s1'), 'cur_applications/app1'), {
    status: 'Pending Verification',
    submittedAt: serverTimestamp(),
    ...stamp('s1'),
  });
  submitBatch.set(doc(as('s1'), 'cur_activity/act1'), {
    applicationId: 'app1',
    referenceNo: 'CUR-2026-0001',
    ownerUid: 's1',
    action: 'SUBMITTED_FOR_VERIFICATION',
    fromStatus: 'Draft',
    toStatus: 'Pending Verification',
    remarks: 'Submitted',
    performedBy: 's1',
    performedByName: 'Staff One',
    performedByRole: 'staff',
    timestamp: serverTimestamp(),
  });
  await assertSucceeds(submitBatch.commit());

  // Standalone cur_activity forgery fails
  await assertFails(
    setDoc(doc(as('s1'), 'cur_activity/forged'), {
      applicationId: 'app1',
      referenceNo: 'CUR-2026-0001',
      ownerUid: 's1',
      action: 'APPROVED_FOR_CUSTOMS',
      fromStatus: 'Pending Verification',
      toStatus: 'Ready for Customs Submission',
      remarks: 'Forged',
      performedBy: 's1',
      performedByName: 'Staff One',
      performedByRole: 'staff',
      timestamp: serverTimestamp(),
    }),
  );

  // Admin correction without remarks fails
  await assertFails(
    updateDoc(doc(as('a1'), 'cur_applications/app1'), {
      status: 'Correction Required',
      review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), remarks: '' },
      ...stamp('a1'),
    }),
  );

  // Admin cannot modify staff-owned fields during review
  await assertFails(
    updateDoc(doc(as('a1'), 'cur_applications/app1'), {
      status: 'Ready for Customs Submission',
      applicantDetails: { ...baseApp().applicantDetails, businessName: 'Admin Edit' },
      review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), remarks: 'ok' },
      ...stamp('a1'),
    }),
  );

  // Admin requests correction with remarks
  const corrBatch = writeBatch(as('a1'));
  corrBatch.update(doc(as('a1'), 'cur_applications/app1'), {
    status: 'Correction Required',
    review: {
      reviewedBy: 'a1',
      reviewedByName: 'Admin Officer',
      reviewedAt: serverTimestamp(),
      remarks: 'Re-upload clearer TIN certificate',
    },
    ...stamp('a1'),
  });
  corrBatch.set(doc(as('a1'), 'cur_activity/act2'), {
    applicationId: 'app1',
    referenceNo: 'CUR-2026-0001',
    ownerUid: 's1',
    action: 'CORRECTION_REQUESTED',
    fromStatus: 'Pending Verification',
    toStatus: 'Correction Required',
    remarks: 'Re-upload clearer TIN certificate',
    performedBy: 'a1',
    performedByName: 'Admin Officer',
    performedByRole: 'admin',
    timestamp: serverTimestamp(),
  });
  await assertSucceeds(corrBatch.commit());

  // Staff resubmits
  await assertSucceeds(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Pending Verification',
      resubmittedAt: serverTimestamp(),
      ...stamp('s1'),
    }),
  );

  // Admin approves
  await assertSucceeds(
    updateDoc(doc(as('a1'), 'cur_applications/app1'), {
      status: 'Ready for Customs Submission',
      review: {
        reviewedBy: 'a1',
        reviewedByName: 'Admin Officer',
        reviewedAt: serverTimestamp(),
        remarks: 'Verified',
      },
      ...stamp('a1'),
    }),
  );

  // Skipping straight to Completed fails
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Completed',
      customsTracking: { customsRegNo: 'REG-1', completionDate: '2026-12-07' },
      ...stamp('s1'),
    }),
  );

  // Staff submits to Customs
  await assertSucceeds(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Submitted to Customs',
      customsTracking: { submissionRef: 'CUS-REF-77', submittedDate: '2026-12-05' },
      ...stamp('s1'),
    }),
  );

  // Staff marks Pending Customs Approval
  await assertSucceeds(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Pending Customs Approval',
      customsTracking: {
        submissionRef: 'CUS-REF-77',
        submittedDate: '2026-12-05',
        pendingApprovalRemarks: 'In Customs processing queue',
      },
      ...stamp('s1'),
    }),
  );

  // Staff completes application
  await assertSucceeds(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      status: 'Completed',
      customsTracking: {
        submissionRef: 'CUS-REF-77',
        submittedDate: '2026-12-05',
        pendingApprovalRemarks: 'In Customs processing queue',
        customsRegNo: 'SL-CUS-2026-889',
        completionDate: '2026-12-07',
      },
      ...stamp('s1'),
    }),
  );

  // Completed application cannot be modified or deleted
  await assertFails(
    updateDoc(doc(as('s1'), 'cur_applications/app1'), {
      payment: { status: 'Paid', date: '2026-12-07', receiptNo: 'R-2' },
      ...stamp('s1'),
    }),
  );

  // cur_activity records are immutable
  await assertFails(updateDoc(doc(as('a1'), 'cur_activity/act1'), { remarks: 'tamper' }));
  await assertFails(deleteDoc(doc(as('a1'), 'cur_activity/act1')));
});

test('counters/cur_applications only allows staff +1 increment and Draft deletion is owner-only', async () => {
  await assertSucceeds(
    setDoc(doc(as('s1'), 'counters/cur_applications'), { year: 2026, value: 1 }),
  );
  await assertFails(
    setDoc(doc(as('s1'), 'counters/cur_applications'), { year: 2026, value: 9 }),
  );
  await assertSucceeds(
    setDoc(doc(as('s1'), 'counters/cur_applications'), { year: 2026, value: 2 }),
  );
  await assertFails(
    setDoc(doc(as('a1'), 'counters/cur_applications'), { year: 2026, value: 3 }),
  );

  await seed('Draft');
  await assertFails(deleteDoc(doc(as('s2'), 'cur_applications/app1')));
  await assertFails(deleteDoc(doc(as('a1'), 'cur_applications/app1')));
  await assertSucceeds(deleteDoc(doc(as('s1'), 'cur_applications/app1')));
});
