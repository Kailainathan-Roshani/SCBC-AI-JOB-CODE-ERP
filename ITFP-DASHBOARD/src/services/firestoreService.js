import { db, storage } from '../firebase/firebase.js';
import { collection, addDoc, doc, getDoc, getDocs, query, where, orderBy, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

export async function listCustomers() { const snap = await getDocs(collection(db, 'itfp_customers')); return snap.docs.map(d => ({ id: d.id, ...d.data() })); }
export async function getCustomer(id) { const snap = await getDoc(doc(db, 'itfp_customers', id)); return snap.exists() ? { id: snap.id, ...snap.data() } : null; }
export async function createCustomer(data) { const r = await addDoc(collection(db, 'itfp_customers'), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }); return r.id; }
export async function updateCustomer(id, data) { await updateDoc(doc(db, 'itfp_customers', id), { ...data, updatedAt: serverTimestamp() }); }

export async function listFilings(assessmentYear) {
  let q = collection(db, 'itfp_filings');
  if (assessmentYear) q = query(q, where('assessmentYear', '==', assessmentYear));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function getFiling(id) { const snap = await getDoc(doc(db, 'itfp_filings', id)); return snap.exists() ? { id: snap.id, ...snap.data() } : null; }
export async function findDuplicateFiling(tin, assessmentYear) {
  const q = query(collection(db, 'itfp_filings'), where('tin', '==', tin), where('assessmentYear', '==', assessmentYear));
  const snap = await getDocs(q);
  return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
}
export async function createFiling(data) { const r = await addDoc(collection(db, 'itfp_filings'), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }); return r.id; }
export async function updateFiling(id, data) { await updateDoc(doc(db, 'itfp_filings', id), { ...data, updatedAt: serverTimestamp() }); }

export async function addStaffNote(filingId, note) { await addDoc(collection(db, 'itfp_staffNotes'), { filingId, note, createdAt: serverTimestamp() }); }
export async function listStaffNotes(filingId) { const q = query(collection(db, 'itfp_staffNotes'), where('filingId', '==', filingId), orderBy('createdAt', 'desc')); const snap = await getDocs(q); return snap.docs.map(d => ({ id: d.id, ...d.data() })); }

export async function getTaxRules(assessmentYear) { const snap = await getDoc(doc(db, 'itfp_taxRules', assessmentYear)); return snap.exists() ? snap.data() : null; }
export async function listTaxRules() { const snap = await getDocs(collection(db, 'itfp_taxRules')); return snap.docs.map(d => ({ id: d.id, ...d.data() })); }
export async function saveTaxRules(assessmentYear, data) {
  try { await updateDoc(doc(db, 'itfp_taxRules', assessmentYear), { ...data, updatedAt: serverTimestamp() }); }
  catch { const { setDoc } = await import('firebase/firestore'); await setDoc(doc(db, 'itfp_taxRules', assessmentYear), { ...data, updatedAt: serverTimestamp() }); }
}
export async function getSystemSettings() { const snap = await getDoc(doc(db, 'itfp_systemSettings', 'main')); return snap.exists() ? snap.data() : { maxFileSize: 5 * 1024 * 1024, t10Mandatory: true }; }

export async function uploadDocument(filingId, file, category) {
  const r = ref(storage, `itfp/${filingId}/${category}/${file.name}`);
  await uploadBytes(r, file);
  const url = await getDownloadURL(r);
  const meta = { filingId, category, name: file.name, size: file.size, type: file.type, url, path: r.fullPath, uploadedAt: serverTimestamp() };
  const docRef = await addDoc(collection(db, 'itfp_documents'), meta);
  return { id: docRef.id, ...meta };
}
export async function listDocuments(filingId) { const q = query(collection(db, 'itfp_documents'), where('filingId', '==', filingId)); const snap = await getDocs(q); return snap.docs.map(d => ({ id: d.id, ...d.data() })); }
export async function deleteDocument(docId, path) { await deleteObject(ref(storage, path)); await deleteDoc(doc(db, 'itfp_documents', docId)); }
export async function addAuditLog(entry) { await addDoc(collection(db, 'itfp_auditLogs'), { ...entry, createdAt: serverTimestamp() }); }