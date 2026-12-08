import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  connectFirestoreEmulator,
} from 'firebase/firestore';
import {
  getStorage,
  connectStorageEmulator,
} from 'firebase/storage';

const ENV_MAP = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
};

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
};

export const missingFirebaseEnvVars = Object.entries(ENV_MAP)
  .filter(([key]) => !firebaseConfig[key])
  .map(([, envName]) => envName);

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export const isStorageConfigured = Boolean(
  isFirebaseConfigured && firebaseConfig.storageBucket
);

export const useFirebaseEmulators =
  import.meta.env.VITE_USE_EMULATORS === 'true';

let app = null;
let db = null;
let storage = null;
let firebaseInitError = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);

    db = getFirestore(app);

    if (firebaseConfig.storageBucket) {
      storage = getStorage(app);
    }

    if (useFirebaseEmulators) {
      connectFirestoreEmulator(db, '127.0.0.1', 8080);

      if (storage) {
        connectStorageEmulator(storage, '127.0.0.1', 9199);
      }

      console.info('Firebase Emulator mode enabled.');
    }
  } catch (err) {
    firebaseInitError = err?.message || 'Failed to initialize Firebase SDK.';
    console.error('Firebase initialization error:', err);
  }
}

export { app, db, storage, firebaseInitError };
