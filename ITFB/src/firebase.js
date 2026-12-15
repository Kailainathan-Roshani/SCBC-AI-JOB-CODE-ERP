import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

/**
 * Dedicated ITFB Firestore collection paths.
 * Must stay isolated from CRG, CUR, F20, and ITFC modules.
 */
export const COLLECTIONS = Object.freeze({
  APPLICATIONS: 'itfb_applications',
  ACTIVITY: 'itfb_activity',
  REGISTRY_KEYS: 'itfb_registryKeys',
  COUNTERS: 'counters',
});

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

const env = import.meta.env || {};

const rawConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: (env.VITE_FIREBASE_APP_ID || '').trim(),
};

const envKeyToConfigProp = {
  VITE_FIREBASE_API_KEY: 'apiKey',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_APP_ID: 'appId',
};

export const missingFirebaseKeys = REQUIRED_ENV_KEYS.filter((envKey) => {
  const val = rawConfig[envKeyToConfigProp[envKey]];
  return !val || val.startsWith('your_') || val === 'undefined';
});

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;
export const firebaseProjectId = isFirebaseConfigured ? rawConfig.projectId : null;

let app = null;
let db = null;
let auth = null;
let firebaseInitializationError = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(rawConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (error) {
    firebaseInitializationError = error;
    app = null;
    db = null;
    auth = null;
  }
}

export { app, db, auth, firebaseInitializationError };

/**
 * Ensures Firestore is configured and initialized before executing any operation.
 */
export function requireFirestore() {
  if (!isFirebaseConfigured) {
    const err = new Error(
      `ITFB Firebase configuration is incomplete. Missing environment variables: ${missingFirebaseKeys.join(', ')}.`
    );
    err.code = 'firebase/not-configured';
    throw err;
  }
  if (firebaseInitializationError || !db) {
    const err = new Error(
      firebaseInitializationError?.message || 'Failed to initialize ITFB Firestore client.'
    );
    err.code = 'firebase/init-failed';
    throw err;
  }
  return db;
}

/**
 * Identifies Firestore security-rule permission errors cleanly so the UI
 * can report SCBC portal authentication requirements honestly.
 */
export function isPermissionDeniedError(error) {
  const code = error?.code || '';
  const msg = (error?.message || '').toLowerCase();
  return (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

/**
 * Formats Firebase/Firestore errors into clear user-facing diagnostics.
 */
export function formatFirebaseError(error) {
  if (!error) return 'An unknown database error occurred.';
  if (error.code === 'firebase/not-configured') {
    return error.message;
  }
  if (isPermissionDeniedError(error)) {
    return 'Firestore access was denied by the existing ITFB security rules. This module requires an authenticated SCBC portal session (or matching rule permissions) to perform this operation.';
  }
  if (error.code === 'unavailable') {
    return 'Firestore service is currently unavailable or offline. Verify your network connection and Firebase configuration.';
  }
  return error.message || 'Firestore operation failed.';
}
