import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

const envToProp = {
  VITE_FIREBASE_API_KEY: 'apiKey',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_APP_ID: 'appId',
};

const rawConfig = {
  apiKey: String(env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: String(env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: String(env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket: String(env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId: String(env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: String(env.VITE_FIREBASE_APP_ID || '').trim(),
};

function isMissingOrPlaceholder(value) {
  if (!value) return true;
  const lower = value.toLowerCase();
  return lower.startsWith('your_') || lower === 'undefined' || lower === 'null';
}

export const missingFirebaseKeys = REQUIRED_ENV_KEYS.filter((key) =>
  isMissingOrPlaceholder(rawConfig[envToProp[key]])
);

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;
export const isStorageConfigured =
  isFirebaseConfigured && !isMissingOrPlaceholder(rawConfig.storageBucket);
export const useEmulators =
  Boolean(env.DEV) && String(env.VITE_USE_FIREBASE_EMULATORS || '').toLowerCase() === 'true';

/**
 * Isolated development/emulator exception for submitting dummy records with Document Pending.
 * ALWAYS returns false in production builds.
 */
export function isDevDocPendingSubmitAllowed() {
  if (env.VITE_DFM_DEMO_MODE === 'true') {
    return true;
  }
  return (
    Boolean(env.DEV) &&
    String(env.VITE_ALLOW_EMULATOR_DOC_PENDING_SUBMIT || '').toLowerCase() === 'true'
  );
}

/**
 * Safe dev-only preview role selector ('staff' | 'admin') when running locally without
 * an active Firebase Auth user. Ignored completely in production builds.
 */
export function getDevPreviewRole() {
  if (!env.DEV) return null;
  const role = String(env.VITE_DEV_PREVIEW_ROLE || 'staff').toLowerCase().trim();
  return role === 'admin' ? 'admin' : 'staff';
}

let app = null;
let db = null;
let auth = null;
let storage = null;
let firebaseInitError = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(rawConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    if (isStorageConfigured && env.VITE_DFM_DEMO_MODE !== 'true') {
      storage = getStorage(app);
    }

    if (useEmulators && !emulatorsConnected) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
      if (storage) {
        connectStorageEmulator(storage, '127.0.0.1', 9199);
      }
      emulatorsConnected = true;
    }
  } catch (err) {
    firebaseInitError = err;
    app = null;
    db = null;
    auth = null;
    storage = null;
  }
}

export { app, db, auth, storage, firebaseInitError };

export function requireFirestore() {
  if (!isFirebaseConfigured) {
    const err = new Error('Database connection has not been configured yet.');
    err.code = 'dfm/not-configured';
    throw err;
  }
  if (firebaseInitError || !db) {
    const err = new Error('Unable to initialize database service. Please try again later.');
    err.code = 'dfm/init-failed';
    throw err;
  }
  return db;
}

export function requireStorage() {
  if (!isFirebaseConfigured || !isStorageConfigured || !storage) {
    const err = new Error(
      'Document storage is currently unavailable. Records can still be saved as Draft with Document Pending status.'
    );
    err.code = 'dfm/storage-unavailable';
    throw err;
  }
  return storage;
}

export function isPermissionDeniedError(error) {
  const code = String(error?.code || '').toLowerCase();
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

export function isStorageUnavailableError(error) {
  const code = String(error?.code || '').toLowerCase();
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === 'dfm/storage-unavailable' ||
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    code === 'storage/retry-limit-exceeded' ||
    code === 'storage/unauthenticated' ||
    code === 'storage/unauthorized' ||
    code === 'storage/unknown' ||
    msg.includes('storage') && (msg.includes('not configured') || msg.includes('bucket') || msg.includes('billing'))
  );
}

/**
 * Formats Firebase/DFM errors into safe, user-facing messages.
 * Never exposes API keys, UIDs, emails, tokens, or project IDs.
 */
export function formatDfmError(error) {
  if (!error) return 'An unexpected error occurred. Please try again.';
  if (error.code === 'dfm/not-configured') {
    return 'Database connection is pending setup. Save and review actions will activate once the service is connected.';
  }
  if (error.code === 'dfm/storage-unavailable') {
    return 'Document storage is currently unavailable. Your financial record data is preserved and marked as Document Pending.';
  }
  if (error.code === 'dfm/integrity-mismatch') {
    return error.message || 'Financial summary verification failed against the stored transaction ledger.';
  }
  if (error.code === 'dfm/validation') {
    return error.message || 'Please resolve the highlighted validation errors and try again.';
  }
  if (isPermissionDeniedError(error)) {
    return 'Access was denied. Please ensure you are signed in with an active authorized SCBC role for this action.';
  }
  if (error.code === 'failed-precondition') {
    return 'A required database index is not yet ready. Please contact the portal administrator to deploy Firestore indexes.';
  }
  if (error.code === 'unavailable') {
    return 'The database service is temporarily unavailable. Check your connection and try again.';
  }
  if (error.code === 'storage/unauthorized') {
    return 'Document upload is not authorized for this record or storage service is unavailable on the current plan.';
  }
  if (error.code === 'storage/canceled') {
    return 'Document upload was canceled.';
  }
  if (error.code === 'storage/quota-exceeded') {
    return 'Document storage quota has been exceeded. Record data remains saved with Document Pending status.';
  }
  if (error.code === 'storage/bucket-not-found' || error.code === 'storage/project-not-found') {
    return 'Document storage bucket is not activated yet. You can save records as Draft with Document Pending status.';
  }
  return error.message || 'Operation failed. Please try again.';
}
