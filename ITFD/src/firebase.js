import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getItfdCollections } from './constants/collections';

function readEnv(key) {
  return String(import.meta.env?.[key] ?? '').trim();
}

function isPlaceholder(val) {
  if (!val) return true;
  const lower = val.toLowerCase();
  return (
    lower.startsWith('your_') ||
    lower.startsWith('your-') ||
    lower.includes('example') ||
    lower === 'undefined' ||
    lower === 'null'
  );
}

const firebaseConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readEnv('VITE_FIREBASE_APP_ID'),
};

export const isSharedTesting =
  readEnv('VITE_ITFD_SHARED_TESTING').toLowerCase() === 'true';

export const collections = getItfdCollections(isSharedTesting);

const requiredCoreKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
export const missingFirebaseEnvKeys = requiredCoreKeys
  .filter((key) => isPlaceholder(firebaseConfig[key]))
  .map((key) => {
    const map = {
      apiKey: 'VITE_FIREBASE_API_KEY',
      authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
      projectId: 'VITE_FIREBASE_PROJECT_ID',
      appId: 'VITE_FIREBASE_APP_ID',
    };
    return map[key];
  });

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;

export const isStorageAvailable =
  isFirebaseConfigured && !isPlaceholder(firebaseConfig.storageBucket);

let firebaseApp = null;
let auth = null;
let db = null;
let storage = null;
let firebaseInitError = null;

if (isFirebaseConfigured) {
  try {
    firebaseApp =
      getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
    if (isStorageAvailable) {
      storage = getStorage(firebaseApp);
    }
  } catch (err) {
    firebaseInitError = err;
  }
}

export { firebaseApp, auth, db, storage, firebaseInitError };
