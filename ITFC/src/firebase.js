import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { EXPECTED_PROJECT_ID, FORBIDDEN_PROJECT_IDS } from './constants/collections';

// Firebase Storage is intentionally NOT imported or initialized in this version.

const envConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
};

const REQUIRED_RUNTIME_KEYS = [
  { envName: 'VITE_FIREBASE_API_KEY', prop: 'apiKey' },
  { envName: 'VITE_FIREBASE_AUTH_DOMAIN', prop: 'authDomain' },
  { envName: 'VITE_FIREBASE_PROJECT_ID', prop: 'projectId' },
  { envName: 'VITE_FIREBASE_MESSAGING_SENDER_ID', prop: 'messagingSenderId' },
  { envName: 'VITE_FIREBASE_APP_ID', prop: 'appId' },
];

const missingKeys = REQUIRED_RUNTIME_KEYS.filter((k) => !envConfig[k.prop]).map(
  (k) => k.envName
);

const normalizedProjectId = envConfig.projectId.toLowerCase();
const isForbiddenProject = FORBIDDEN_PROJECT_IDS.some(
  (forbidden) => normalizedProjectId === forbidden || normalizedProjectId.includes(forbidden)
);
const isExpectedProject =
  normalizedProjectId === '' || normalizedProjectId === EXPECTED_PROJECT_ID;

const isProjectValid =
  Boolean(envConfig.projectId) &&
  normalizedProjectId === EXPECTED_PROJECT_ID &&
  !isForbiddenProject;

const isConfigured = missingKeys.length === 0 && isProjectValid;

let configIssue = null;
if (isForbiddenProject || (envConfig.projectId && !isExpectedProject)) {
  configIssue = `Invalid Firebase project "${envConfig.projectId}". ITFC must only connect to "${EXPECTED_PROJECT_ID}".`;
} else if (missingKeys.length > 0) {
  configIssue = `Firebase environment variables not configured: ${missingKeys.join(', ')}.`;
}

let app = null;
let auth = null;
let db = null;
let initError = null;

if (isConfigured) {
  try {
    const firebaseConfig = {
      apiKey: envConfig.apiKey,
      authDomain: envConfig.authDomain,
      projectId: envConfig.projectId,
      ...(envConfig.storageBucket ? { storageBucket: envConfig.storageBucket } : {}),
      messagingSenderId: envConfig.messagingSenderId,
      appId: envConfig.appId,
    };
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    initError = error?.message || 'Failed to initialize SCBC-ITFC Firebase SDK.';
  }
}

export const firebaseStatus = Object.freeze({
  expectedProjectId: EXPECTED_PROJECT_ID,
  configuredProjectId: envConfig.projectId || EXPECTED_PROJECT_ID,
  isConfigured: isConfigured && !initError,
  isProjectValid,
  missingKeys,
  configIssue: initError || configIssue,
  storageEnabled: false,
});

export { app, auth, db };
