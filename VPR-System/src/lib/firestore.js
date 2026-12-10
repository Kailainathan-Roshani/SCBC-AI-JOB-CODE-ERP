import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { generateClientCode } from './clientCode';
import { logAction } from './audit';

const COLLECTION_NAME = 'vpr_applications';

function ensureConfigured() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase is not configured. Update .env with your VITE_FIREBASE_* project settings.'
    );
  }
}

export async function addApplication(formData) {
  ensureConfigured();
  const clientCode = await generateClientCode();
  const nowIso = new Date().toISOString();

  const payload = {
    clientCode,
    status: 'Pending',
    submittedAt: serverTimestamp(),
    reviewedAt: null,
    reviewerName: null,
    employeeRemarks: null,
    personal: formData.personal,
    visa: formData.visa,
    employment: formData.employment || null,
    business:
      formData.employment?.status === 'Self-Employed' ||
      formData.employment?.status === 'Business Owner'
        ? formData.business
        : null,
    financial: formData.financial,
    sponsor: formData.sponsor?.hasSponsor === 'Yes' ? formData.sponsor : null,
    travelHistory: formData.travelHistory,
    family: formData.family,
    property: formData.property,
    documents: formData.documents || [],
    declaration: {
      accepted: Boolean(formData.declaration?.accepted),
      signature: formData.declaration?.signature || '',
      submittedAt: nowIso,
    },
  };

  const docRef = await addDoc(collection(db, COLLECTION_NAME), payload);

  await logAction('CREATE_APPLICATION', COLLECTION_NAME, docRef.id, null, {
    clientCode,
    status: 'Pending',
    applicant: formData.personal?.fullName || '',
  });

  return { id: docRef.id, clientCode };
}

export async function getApplication(id) {
  ensureConfigured();
  const snap = await getDoc(doc(db, COLLECTION_NAME, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getApplicationByCode(clientCode) {
  ensureConfigured();
  const q = query(
    collection(db, COLLECTION_NAME),
    where('clientCode', '==', clientCode),
    limit(1)
  );
  const snaps = await getDocs(q);
  if (snaps.empty) return null;
  const first = snaps.docs[0];
  return { id: first.id, ...first.data() };
}

export async function updateApplication(id, updates, beforeSnapshot = null) {
  ensureConfigured();
  const docRef = doc(db, COLLECTION_NAME, id);
  const patch = {
    ...updates,
    reviewedAt: serverTimestamp(),
  };

  await updateDoc(docRef, patch);

  await logAction(
    'REVIEW_APPLICATION',
    COLLECTION_NAME,
    id,
    beforeSnapshot
      ? {
          status: beforeSnapshot.status || null,
          reviewerName: beforeSnapshot.reviewerName || null,
          employeeRemarks: beforeSnapshot.employeeRemarks || null,
        }
      : null,
    {
      status: updates.status || null,
      reviewerName: updates.reviewerName || null,
      employeeRemarks: updates.employeeRemarks || null,
    }
  );

  return true;
}

export async function listApplications() {
  ensureConfigured();
  const q = query(collection(db, COLLECTION_NAME), orderBy('submittedAt', 'desc'));
  const snaps = await getDocs(q);
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }));
}
