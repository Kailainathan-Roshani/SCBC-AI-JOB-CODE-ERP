// Run with Firebase Emulators: npm run test:rules
import test, { after, before, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'cur-storage-test',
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
    await setDoc(doc(db, 'cur_applications/app1'), { createdBy: 's1', status: 'Draft' });
  });
});

test('unauthenticated users cannot read or upload CUR documents', async () => {
  const file = ref(env.unauthenticatedContext().storage(), 'cur_documents/app1/businessRegistration/100_br.pdf');
  await assertFails(uploadBytes(file, data, pdfMeta));
  await assertFails(getBytes(file));
});

test('staff owner can upload, read, and delete in Draft/Correction Required; other staff denied; admin read-only', async () => {
  const s1File = ref(as('s1').storage(), 'cur_documents/app1/businessRegistration/100_br.pdf');
  const s2File = ref(as('s2').storage(), 'cur_documents/app1/businessRegistration/100_br.pdf');
  const a1File = ref(as('a1').storage(), 'cur_documents/app1/businessRegistration/100_br.pdf');

  await assertSucceeds(uploadBytes(s1File, data, pdfMeta));
  await assertSucceeds(getBytes(s1File));
  await assertSucceeds(getBytes(a1File));

  await assertFails(getBytes(s2File));
  await assertFails(uploadBytes(s2File, data, pdfMeta));
  await assertFails(deleteObject(s2File));

  await assertFails(uploadBytes(a1File, data, pdfMeta));
  await assertFails(deleteObject(a1File));

  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'cur_applications/app1'), { createdBy: 's1', status: 'Correction Required' }),
  );
  await assertSucceeds(
    uploadBytes(ref(as('s1').storage(), 'cur_documents/app1/form1Or20/200_form1.jpg'), data, {
      contentType: 'image/jpeg',
    }),
  );
  await assertSucceeds(deleteObject(s1File));
});

test('storage enforces status lock, 7 document keys, MIME types, extensions, and 10 MB limit', async () => {
  const storage = as('s1').storage();

  await assertFails(
    uploadBytes(ref(storage, 'cur_documents/app1/unknownKey/100_doc.pdf'), data, pdfMeta),
  );
  await assertFails(
    uploadBytes(ref(storage, 'cur_documents/app1/tinCertificate/100_bad.exe'), data, {
      contentType: 'application/x-msdownload',
    }),
  );
  await assertFails(
    uploadBytes(ref(storage, 'cur_documents/app1/tinCertificate/100_spoof.exe'), data, pdfMeta),
  );
  await assertFails(
    uploadBytes(ref(storage, 'cur_documents/app1/tinCertificate/100_empty.pdf'), new Uint8Array(0), pdfMeta),
  );
  await assertFails(
    uploadBytes(
      ref(storage, 'cur_documents/app1/tinCertificate/100_oversize.pdf'),
      new Uint8Array(10 * 1024 * 1024 + 1),
      pdfMeta,
    ),
  );
  await assertSucceeds(
    uploadBytes(
      ref(storage, 'cur_documents/app1/tinCertificate/100_exact10mb.pdf'),
      new Uint8Array(10 * 1024 * 1024),
      pdfMeta,
    ),
  );

  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'cur_applications/app1'), { createdBy: 's1', status: 'Pending Verification' }),
  );
  await assertFails(
    uploadBytes(ref(storage, 'cur_documents/app1/tinCertificate/200_new.pdf'), data, pdfMeta),
  );
});
