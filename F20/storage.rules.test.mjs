import test, { after, before, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'f20-storage-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});
after(async () => env.cleanup());

const as = (uid) => env.authenticatedContext(uid);
const data = new Uint8Array([1, 2, 3]);
const pdfMeta = { contentType: 'application/pdf' };

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/s1'), { role: 'staff', active: true });
    await setDoc(doc(db, 'users/s2'), { role: 'staff', active: true });
    await setDoc(doc(db, 'users/a1'), { role: 'admin', active: true });
    await setDoc(doc(db, 'f20_applications/app1'), { createdBy: 's1', status: 'Draft' });
  });
});

test('storage access follows F20 ownership, role, status, type, and size rules', async () => {
  const s1File = ref(as('s1').storage(), 'f20/app1/supportingFiles/test.pdf');
  const s2File = ref(as('s2').storage(), 'f20/app1/supportingFiles/test.pdf');
  const a1File = ref(as('a1').storage(), 'f20/app1/supportingFiles/test.pdf');

  await assertSucceeds(uploadBytes(s1File, data, pdfMeta));
  await assertSucceeds(getBytes(s1File));
  await assertSucceeds(getBytes(a1File));
  await assertFails(getBytes(s2File));
  await assertFails(uploadBytes(a1File, data, pdfMeta));
  await assertFails(deleteObject(a1File));

  await assertFails(uploadBytes(ref(as('s1').storage(), 'f20/app1/supportingFiles/bad.exe'), data, { contentType: 'application/x-msdownload' }));
  await assertFails(uploadBytes(ref(as('s1').storage(), 'f20/app1/invalidCat/a.pdf'), data, pdfMeta));
  await assertFails(uploadBytes(ref(as('s1').storage(), 'f20/app1/supportingFiles/big.pdf'), new Uint8Array(10 * 1024 * 1024 + 1), pdfMeta));
  await assertSucceeds(deleteObject(s1File));
});
