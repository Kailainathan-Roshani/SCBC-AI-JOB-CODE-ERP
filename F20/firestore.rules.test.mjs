// Run with Firebase Emulator: npm run test:rules
import test, { after, before, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'f20-rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
after(async () => env.cleanup());

const as = (uid) => env.authenticatedContext(uid).firestore();
const stamp = (uid) => ({ updatedAt: serverTimestamp(), updatedBy: uid });

const baseApp = (extra = {}) => ({
  refNo: 'F20-2026-00001',
  status: 'Draft',
  createdBy: 's1',
  createdByName: 'Staff 1',
  client: { fullName: 'Client A', contactNumber: '0771234567', email: 'c@example.com', address: 'Colombo' },
  f20Details: { requestTitle: 'Onboarding Record', serviceCategory: 'General Consultancy Service', priority: 'Normal', description: 'Details here' },
  documents: { supportingFiles: [{ name: 'a.pdf', path: 'f20/app1/supportingFiles/a.pdf', url: 'u' }], clientIdentification: [], correspondence: [] },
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

const seed = (status, extra = {}) => env.withSecurityRulesDisabled((ctx) => (
  setDoc(doc(ctx.firestore(), 'f20_applications/app1'), baseApp({ status, ...extra }))
));

test('unauthenticated users are denied and staff see only own applications', async () => {
  await seed('Draft');
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'f20_applications/app1')));
  await assertSucceeds(getDoc(doc(as('s1'), 'f20_applications/app1')));
  await assertFails(getDoc(doc(as('s2'), 'f20_applications/app1')));
  await assertSucceeds(getDoc(doc(as('a1'), 'f20_applications/app1')));
  await assertSucceeds(getDocs(query(collection(as('s1'), 'f20_applications'), where('createdBy', '==', 's1'))));
  await assertFails(getDocs(collection(as('s1'), 'f20_applications')));
});

test('staff workflow: create Draft, submit, admin review, correction, resubmit, approve, complete', async () => {
  await seed('Draft');
  await assertSucceeds(updateDoc(doc(as('s1'), 'f20_applications/app1'), {
    status: 'Submitted',
    submittedAt: serverTimestamp(),
    ...stamp('s1'),
  }));
  await assertFails(updateDoc(doc(as('s1'), 'f20_applications/app1'), {
    client: { fullName: 'Tamper' },
    ...stamp('s1'),
  }));

  await assertSucceeds(updateDoc(doc(as('a1'), 'f20_applications/app1'), {
    status: 'Under Review',
    review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), comments: '' },
    ...stamp('a1'),
  }));

  await assertFails(updateDoc(doc(as('a1'), 'f20_applications/app1'), {
    status: 'Correction Required',
    review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), comments: '' },
    ...stamp('a1'),
  }));

  await assertSucceeds(updateDoc(doc(as('a1'), 'f20_applications/app1'), {
    status: 'Correction Required',
    review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), comments: 'Upload clearer scan' },
    ...stamp('a1'),
  }));

  await assertSucceeds(updateDoc(doc(as('s1'), 'f20_applications/app1'), {
    status: 'Resubmitted',
    resubmittedAt: serverTimestamp(),
    ...stamp('s1'),
  }));

  await assertSucceeds(updateDoc(doc(as('a1'), 'f20_applications/app1'), {
    status: 'Approved',
    review: { reviewedBy: 'a1', reviewedByName: 'Admin', reviewedAt: serverTimestamp(), comments: 'Approved' },
    ...stamp('a1'),
  }));

  await assertSucceeds(updateDoc(doc(as('a1'), 'f20_applications/app1'), {
    status: 'Completed',
    completedBy: 'a1',
    completedByName: 'Admin',
    completedAt: serverTimestamp(),
    completionNote: 'Done',
    ...stamp('a1'),
  }));
});

test('users cannot elevate role and history is immutable', async () => {
  await assertFails(updateDoc(doc(as('s1'), 'users/s1'), { role: 'admin' }));
  await seed('Draft');

  const batch = writeBatch(as('s1'));
  batch.update(doc(as('s1'), 'f20_applications/app1'), { status: 'Submitted', submittedAt: serverTimestamp(), ...stamp('s1') });
  batch.set(doc(as('s1'), 'f20_applications/app1/history/h1'), {
    action: 'Application Submitted',
    fromStatus: 'Draft',
    toStatus: 'Submitted',
    comment: 'Submitted',
    by: 's1',
    byName: 'S1',
    byRole: 'staff',
    at: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  await assertFails(updateDoc(doc(as('a1'), 'f20_applications/app1/history/h1'), { comment: 'tamper' }));
  await assertFails(deleteDoc(doc(as('a1'), 'f20_applications/app1/history/h1')));
});
