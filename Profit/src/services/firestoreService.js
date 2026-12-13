import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';

export const COLLECTIONS = {
  INCOMES: 'incomes',
  EXPENSES: 'expenses',
  SALES: 'sales',
  PURCHASES: 'purchases',
  USERS: 'users',
  SETTINGS: 'settings',
};

function assertFirestoreReady() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Add your VITE_FIREBASE_* credentials in a .env file to connect Cloud Firestore.'
    );
  }
}

function normalizeDoc(docSnap) {
  const data = docSnap.data();
  return {
    docId: docSnap.id,
    ...data,
  };
}

function formatFirestoreError(error, fallbackMessage) {
  if (error?.code === 'permission-denied') {
    return new Error(
      'Missing or insufficient permissions in Cloud Firestore. Update your Firestore Security Rules in the Firebase Console (see firestore.rules) to allow access for these collections.'
    );
  }
  return new Error(error?.message || fallbackMessage);
}

export async function getAllRecords(collectionName, sortField = 'createdAt') {
  assertFirestoreReady();
  try {
    const colRef = collection(db, collectionName);
    const q = query(colRef, orderBy(sortField, 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(normalizeDoc);
  } catch (error) {
    // Fallback without orderBy if an index or legacy doc lacks sortField
    if (error?.code === 'failed-precondition' || error?.code === 'invalid-argument') {
      const snapshot = await getDocs(collection(db, collectionName));
      return snapshot.docs.map(normalizeDoc);
    }
    throw formatFirestoreError(error, `Failed to load records from ${collectionName}.`);
  }
}

export async function createRecord(collectionName, payload) {
  assertFirestoreReady();
  try {
    const colRef = collection(db, collectionName);
    const docRef = await addDoc(colRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      docId: docRef.id,
      ...payload,
    };
  } catch (error) {
    throw formatFirestoreError(error, `Failed to save record in ${collectionName}.`);
  }
}

export async function updateRecord(collectionName, docId, payload) {
  assertFirestoreReady();
  if (!docId) {
    throw new Error('Missing record identifier for update.');
  }
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return {
      docId,
      ...payload,
    };
  } catch (error) {
    throw formatFirestoreError(error, `Failed to update record in ${collectionName}.`);
  }
}

export async function deleteRecord(collectionName, docId) {
  assertFirestoreReady();
  if (!docId) {
    throw new Error('Missing record identifier for deletion.');
  }
  try {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
  } catch (error) {
    throw formatFirestoreError(error, `Failed to delete record from ${collectionName}.`);
  }
}

export async function getCompanySettings(defaultSettings) {
  assertFirestoreReady();
  try {
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'company');
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return defaultSettings;
    }
    return {
      ...defaultSettings,
      ...snap.data(),
    };
  } catch (error) {
    throw formatFirestoreError(error, 'Failed to load company settings.');
  }
}

export async function saveCompanySettings(settingsData) {
  assertFirestoreReady();
  try {
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'company');
    await setDoc(
      docRef,
      {
        ...settingsData,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return settingsData;
  } catch (error) {
    throw formatFirestoreError(error, 'Failed to save company settings.');
  }
}
