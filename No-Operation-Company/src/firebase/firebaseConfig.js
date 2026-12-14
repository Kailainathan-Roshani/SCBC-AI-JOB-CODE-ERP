import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const PLACEHOLDER_MARKERS = ['your_api_key', 'your_project_id', 'your_app_id', 'your_messaging'];

function isValidEnvValue(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_MARKERS.some((marker) => trimmed.toLowerCase().includes(marker));
}

export function isValidStorageBucketFormat(bucket) {
  if (!isValidEnvValue(bucket)) return false;
  const trimmed = bucket.trim();
  return trimmed.endsWith('.firebasestorage.app') || trimmed.endsWith('.appspot.com');
}

export function getMissingFirebaseEnvKeys() {
  const required = [
    ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
    ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['VITE_FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
    ['VITE_FIREBASE_MESSAGING_SENDER_ID', firebaseConfig.messagingSenderId],
    ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
  ];
  return required.filter(([, val]) => !isValidEnvValue(val)).map(([key]) => key);
}

export function isFirebaseConfigured() {
  return getMissingFirebaseEnvKeys().length === 0;
}

let firebaseApp = null;
let firebaseAuth = null;
let firestoreDb = null;
let firebaseStorage = null;
let initializationError = null;

if (isFirebaseConfigured()) {
  try {
    firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);

    if (isValidStorageBucketFormat(firebaseConfig.storageBucket)) {
      firebaseStorage = getStorage(firebaseApp);
      firebaseStorage.maxUploadRetryTime = 15000;
      firebaseStorage.maxOperationRetryTime = 15000;
    }
  } catch (err) {
    initializationError = err;
  }
}

export function getCurrentUserId() {
  return firebaseAuth?.currentUser?.uid || 'anonymous';
}

export function getFirebaseServices() {
  return {
    configured: isFirebaseConfigured() && !initializationError,
    missingKeys: getMissingFirebaseEnvKeys(),
    initializationError,
    projectId: firebaseConfig.projectId || '',
    storageBucket: firebaseConfig.storageBucket || '',
    app: firebaseApp,
    auth: firebaseAuth,
    db: firestoreDb,
    storage: firebaseStorage,
  };
}

export function formatFirebaseError(err, context = 'Firebase operation') {
  const code = err?.code || '';
  const rawMessage = err?.message || 'Unexpected error';

  if (code === 'permission-denied' || rawMessage.includes('PERMISSION_DENIED')) {
    return `${context} denied by Firestore security rules (permission-denied). Publish firestore.rules in Firebase Console for project "${firebaseConfig.projectId || 'your project'}".`;
  }
  if (
    code === 'unavailable' ||
    rawMessage.toLowerCase().includes('network') ||
    rawMessage.toLowerCase().includes('offline')
  ) {
    return `${context} failed due to a network or connectivity error. Check your internet connection and retry.`;
  }
  if (code === 'not-found') {
    return `${context}: The requested Cloud Firestore document was not found.`;
  }
  if (code === 'storage/unauthorized') {
    return `${context} denied by Firebase Storage security rules (storage/unauthorized).`;
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return `${context}: Firebase Storage bucket "${firebaseConfig.storageBucket}" was not found.`;
  }
  if (code === 'storage/canceled') {
    return `${context}: File upload was canceled.`;
  }
  if (code === 'storage/retry-limit-exceeded') {
    return `${context}: Upload timed out after repeated retries.`;
  }
  if (code === 'storage/invalid-argument') {
    return `${context}: Invalid upload path or file metadata.`;
  }
  if (code === 'storage/unknown') {
    return `${context}: Storage error (storage/unknown).`;
  }
  return `${context}: ${rawMessage}`;
}

export const auth = firebaseAuth;
export const storage = firebaseStorage;
export const db = firestoreDb;
export const app = firebaseApp;
export { firebaseApp, firebaseAuth, firestoreDb, firebaseStorage };
