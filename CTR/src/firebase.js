import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

const ENV = import.meta.env || {};

const firebaseConfig = {
  apiKey: ENV.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: ENV.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: ENV.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: ENV.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: ENV.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: ENV.VITE_FIREBASE_APP_ID?.trim() || '',
};

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

export function getFirebaseConfigDiagnostics() {
  const missingKeys = REQUIRED_KEYS.filter((key) => !firebaseConfig[key]);
  const anyPresent = Object.values(firebaseConfig).some(Boolean);
  const isConfigured = missingKeys.length === 0;
  const isPartial = anyPresent && !isConfigured;
  const useEmulator = String(ENV.VITE_USE_FIREBASE_EMULATOR || '').toLowerCase() === 'true';
  const storageExplicitlyEnabled =
    String(ENV.VITE_FIREBASE_STORAGE_ENABLED || '').toLowerCase() === 'true';
  const storageConfigured = Boolean(firebaseConfig.storageBucket);
  const storageAvailable =
    isConfigured && (useEmulator || (storageExplicitlyEnabled && storageConfigured));

  let connectionMessage = null;
  if (isPartial) {
    connectionMessage =
      'Backend configuration is incomplete. Please supply all required environment variables before connecting to live services.';
  } else if (!isConfigured && !useEmulator) {
    connectionMessage =
      'Running in authorized local test mode because backend credentials are not configured yet.';
  }

  return {
    isConfigured: isConfigured || useEmulator,
    isPartial,
    missingKeys,
    useEmulator,
    storageAvailable,
    storageConfigured,
    storageExplicitlyEnabled,
    connectionMessage,
  };
}

export function isLocalTestSessionAllowed() {
  const flag = String(ENV.VITE_CTR_LOCAL_TEST_SESSION ?? 'true').toLowerCase();
  return flag !== 'false';
}

export function isDevDummySubmissionAllowed() {
  const flag = String(ENV.VITE_CTR_ALLOW_DEV_DUMMY_SUBMISSION ?? '').toLowerCase();
  const diagnostics = getFirebaseConfigDiagnostics();
  return Boolean(ENV.DEV || !diagnostics.isConfigured) && flag === 'true';
}

let cachedInstances = null;
let emulatorConnected = false;

export function getFirebaseInstances() {
  if (cachedInstances) {
    return cachedInstances;
  }

  const diagnostics = getFirebaseConfigDiagnostics();
  if (!diagnostics.isConfigured) {
    cachedInstances = {
      app: null,
      auth: null,
      db: null,
      storage: null,
      diagnostics,
      initError: diagnostics.isPartial ? diagnostics.connectionMessage : null,
    };
    return cachedInstances;
  }

  try {
    const effectiveConfig = diagnostics.useEmulator && diagnostics.missingKeys.length > 0
      ? {
          apiKey: firebaseConfig.apiKey || 'demo-ctr-api-key',
          authDomain: firebaseConfig.authDomain || 'demo-ctr.firebaseapp.com',
          projectId: firebaseConfig.projectId || 'demo-scbc-ctr',
          storageBucket: firebaseConfig.storageBucket || 'demo-scbc-ctr.appspot.com',
          appId: firebaseConfig.appId || '1:000000000000:web:ctrlocaltest',
        }
      : firebaseConfig;

    const app = getApps().length > 0 ? getApp() : initializeApp(effectiveConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = diagnostics.storageAvailable ? getStorage(app) : null;

    if (diagnostics.useEmulator && !emulatorConnected) {
      const authHost = ENV.VITE_AUTH_EMULATOR_HOST || '127.0.0.1';
      const authPort = Number(ENV.VITE_AUTH_EMULATOR_PORT || 9099);
      const fsHost = ENV.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
      const fsPort = Number(ENV.VITE_FIRESTORE_EMULATOR_PORT || 8080);
      const stHost = ENV.VITE_STORAGE_EMULATOR_HOST || '127.0.0.1';
      const stPort = Number(ENV.VITE_STORAGE_EMULATOR_PORT || 9199);

      connectAuthEmulator(auth, `http://${authHost}:${authPort}`, { disableWarnings: true });
      connectFirestoreEmulator(db, fsHost, fsPort);
      if (storage) {
        connectStorageEmulator(storage, stHost, stPort);
      }
      emulatorConnected = true;
    }

    cachedInstances = {
      app,
      auth,
      db,
      storage,
      diagnostics,
      initError: null,
    };
  } catch (error) {
    cachedInstances = {
      app: null,
      auth: null,
      db: null,
      storage: null,
      diagnostics,
      initError: error?.message || 'Unable to initialize backend services.',
    };
  }

  return cachedInstances;
}

export function resetFirebaseInstanceCacheForTest() {
  cachedInstances = null;
}
