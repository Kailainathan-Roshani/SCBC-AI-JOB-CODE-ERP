import {
  doc, getDoc, setDoc, getDocs, collection, query, where, orderBy, addDoc, runTransaction,
  serverTimestamp, deleteDoc, increment, writeBatch, onSnapshot,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../firebase.js';
import { SEED_RULES } from './taxRules.js';
import { filingKey, canTransition, ruleKey } from './workflow.js';
import { sanitize } from './validators.js';

export const DEFAULT_SETTINGS = { tinPattern: '^\\d{9}$', maxFileMB: 10, t10Required: true, deadlines: [] };

export async function ensureSeeds() {
  for (const [id, rule] of Object.entries(SEED_RULES)) {
    const r = doc(db, 'taxRules', id);
    if (!(await getDoc(r)).exists()) await setDoc(r, rule);
  }
  const s = doc(db, 'systemSettings', 'app');
  if (!(await getDoc(s)).exists()) await setDoc(s, DEFAULT_SETTINGS);
}
export const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...((await getDoc(doc(db, 'systemSettings', 'app'))).data() || {}) });
export const subscribeSettings = (next, error) =>
  onSnapshot(doc(db, 'systemSettings', 'app'), (s) => next({ ...DEFAULT_SETTINGS, ...(s.data() || {}) }), error);
export const saveSettings = (s) => setDoc(doc(db, 'systemSettings', 'app'), s, { merge: true });
export const getRule = async (ay) => { const s = await getDoc(doc(db, 'taxRules', ruleKey(ay))); return s.exists() ? s.data() : null; };
export const listRules = async () => (await getDocs(collection(db, 'taxRules'))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const saveRule = (id, rule) => setDoc(doc(db, 'taxRules', id), rule);

export const audit = (filingId, action, detail = '') =>
  addDoc(collection(db, 'auditLogs'), { filingId, action, detail, at: serverTimestamp() }).catch(() => {});

// Duplicate-safe creation: deterministic id + transaction.
export async function createFiling(d) {
  const id = filingKey(d.tin, d.assessmentYear);
  const fref = doc(db, 'filings', id);
  await runTransaction(db, async (tx) => {
    if ((await tx.get(fref)).exists()) { const e = new Error('duplicate'); e.code = 'duplicate'; e.id = id; throw e; }
    tx.set(fref, {
      ...d, fullName: sanitize(d.fullName), tin: String(d.tin).trim(), employers: [], deductions: [],
      otherAssessable: '', otherCredits: '', status: 'Draft', docCounts: {},
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(), completedAt: null, filedAt: null, filingReference: '',
    });
    tx.set(doc(db, 'customers', String(d.tin).trim()), { tin: String(d.tin).trim(), fullName: sanitize(d.fullName), nic: d.nic,
      phone: d.phone || '', email: d.email || '', address: d.address || '', marital: d.marital || '', updatedAt: serverTimestamp() }, { merge: true });
  });
  await audit(id, 'created');
  return id;
}
export async function getFiling(id) { const s = await getDoc(doc(db, 'filings', id)); return s.exists() ? { id, ...s.data() } : null; }
export async function saveFiling(id, data) {
  // Status, dates and counters are never written by auto-save.
  const { createdAt, completedAt, filedAt, status, docCounts, id: _i, ...rest } = data;
  const b = writeBatch(db);
  b.set(doc(db, 'filings', id), { ...rest, updatedAt: serverTimestamp() }, { merge: true });
  b.set(doc(db, 'customers', data.tin), { tin: data.tin, fullName: sanitize(data.fullName), nic: data.nic, phone: data.phone || '',
    email: data.email || '', address: data.address || '', marital: data.marital || '', updatedAt: serverTimestamp() }, { merge: true });
  await b.commit();
}
export const listFilings = async () => (await getDocs(query(collection(db, 'filings'), orderBy('updatedAt', 'desc')))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const subscribeFilings = (next, error) =>
  onSnapshot(query(collection(db, 'filings'), orderBy('updatedAt', 'desc')), (s) =>
    next(s.docs.map((d) => ({ id: d.id, ...d.data() }))), error);
export const listCustomerFilings = async (tin) => (await getDocs(query(collection(db, 'filings'), where('tin', '==', tin)))).docs.map((d) => ({ id: d.id, ...d.data() }))
  .sort((a, b) => a.assessmentYear.localeCompare(b.assessmentYear));
export const listCustomers = async () => (await getDocs(collection(db, 'customers'))).docs.map((d) => ({ tin: d.id, ...d.data() }))
  .sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || '')));
export const subscribeCustomers = (next, error) =>
  onSnapshot(collection(db, 'customers'), (s) => next(s.docs.map((d) => ({ tin: d.id, ...d.data() }))), error);
export const countCustomers = async () => (await getDocs(collection(db, 'customers'))).size;
export const getCustomer = async (tin) => {
  const s = await getDoc(doc(db, 'customers', String(tin).trim()));
  return s.exists() ? { tin: s.id, ...s.data() } : null;
};
export async function saveCustomer(d, mode = 'create') {
  const tin = String(d.tin || '').trim();
  if (!tin) throw new Error('TIN is required.');
  const ref = doc(db, 'customers', tin);
  await runTransaction(db, async (tx) => {
    const existing = await tx.get(ref);
    if (mode === 'create' && existing.exists()) {
      const e = new Error('A customer with this TIN already exists.');
      e.code = 'duplicate'; e.tin = tin; throw e;
    }
    tx.set(ref, {
      tin, fullName: sanitize(d.fullName), nic: String(d.nic || '').trim(), phone: String(d.phone || '').trim(),
      email: String(d.email || '').trim(), address: String(d.address || '').trim(),
      marital: d.marital || 'Other / Not Specified', updatedAt: serverTimestamp(),
      ...(mode === 'create' ? { createdAt: serverTimestamp() } : {}),
    }, { merge: true });
  });
  if (mode === 'edit') {
    const filings = await getDocs(query(collection(db, 'filings'), where('tin', '==', tin)));
    if (!filings.empty) {
      const batch = writeBatch(db);
      filings.forEach((s) => batch.set(s.ref, {
        fullName: sanitize(d.fullName), nic: String(d.nic || '').trim(), phone: String(d.phone || '').trim(),
        email: String(d.email || '').trim(), address: String(d.address || '').trim(),
        marital: d.marital || 'Other / Not Specified', updatedAt: serverTimestamp(),
      }, { merge: true }));
      await batch.commit();
    }
  }
  await audit(`customer:${tin}`, mode === 'create' ? 'customer:created' : 'customer:updated', tin);
  return tin;
}

export async function setStatus(id, to, extra = {}) {
  const fref = doc(db, 'filings', id);
  await runTransaction(db, async (tx) => {
    const cur = (await tx.get(fref)).data();
    if (!canTransition(cur.status, to)) throw new Error(`Cannot move from ${cur.status} to ${to}.`);
    const patch = { status: to, updatedAt: serverTimestamp() };
    if (to === 'Filed' && typeof extra.filingReference === 'string') patch.filingReference = extra.filingReference;
    if (to === 'Completed') patch.completedAt = serverTimestamp();
    if (to === 'Filed') patch.filedAt = serverTimestamp();
    tx.update(fref, patch);
  });
  await audit(id, `status:${to}`, extra.filingReference || '');
}

export const addNote = (id, text) => addDoc(collection(db, 'filings', id, 'notes'), { text: sanitize(text), createdAt: serverTimestamp() });
export const listNotes = async (id) => (await getDocs(query(collection(db, 'filings', id, 'notes'), orderBy('createdAt', 'desc')))).docs.map((d) => ({ id: d.id, ...d.data() }));

export async function uploadDoc(id, file, category, employerIdx, onProgress) {
  const path = `filings/${id}/${category.replace(/\W+/g, '_')}/${Date.now()}_${file.name.replace(/[^\w.\-]/g, '_')}`;
  const storageRef = ref(storage, path);
  await new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type });
    task.on('state_changed',
      (snapshot) => onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)),
      reject,
      () => resolve());
  });
  try {
    await addDoc(collection(db, 'filings', id, 'documents'), { name: file.name, size: file.size, type: file.type, category, employerIdx, path, uploadedAt: serverTimestamp() });
    await setDoc(doc(db, 'filings', id), { docCounts: { [category]: increment(1) } }, { merge: true });
    await audit(id, 'document:upload', `${category}: ${file.name}`);
  } catch (error) {
    await deleteObject(storageRef).catch(() => {});
    throw error;
  }
}
export const listDocs = async (id) => (await getDocs(query(collection(db, 'filings', id, 'documents'), orderBy('uploadedAt', 'desc')))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const docUrl = (path) => getDownloadURL(ref(storage, path));
export async function deleteDocument(id, d) {
  await deleteObject(ref(storage, d.path));
  await deleteDoc(doc(db, 'filings', id, 'documents', d.id));
  await setDoc(doc(db, 'filings', id), { docCounts: { [d.category]: increment(-1) } }, { merge: true });
  await audit(id, 'document:delete', d.name);
}
