import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const isPlaceholder = (val) =>
  !val ||
  String(val).trim().length === 0 ||
  String(val).startsWith('your_') ||
  val === 'undefined';

const requiredKeys = [
  ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['VITE_FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
  ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
];

const missingKeys = requiredKeys
  .filter(([, value]) => isPlaceholder(value))
  .map(([key]) => key);

export const isFirebaseConfigured = missingKeys.length === 0;

let app = null;
let auth = null;
let db = null;
let storage = null;
let analytics = null;
let initError = isFirebaseConfigured
  ? null
  : `Missing or placeholder Firebase env vars: ${missingKeys.join(', ')}`;
let authInitPromise = null;
let authErrorMessage = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);

    if (typeof window !== 'undefined' && !isPlaceholder(firebaseConfig.measurementId)) {
      isSupported()
        .then((supported) => {
          if (supported && app) {
            analytics = getAnalytics(app);
          }
        })
        .catch(() => {});
    }
  } catch (err) {
    initError = err?.message || 'Failed to initialize Firebase SDK.';
  }
}

const formatAuthError = (err) => {
  const code = err?.code || '';
  if (code === 'auth/configuration-not-found') {
    return `Firebase Authentication is not initialized in project "${firebaseConfig.projectId}". Open Firebase Console → Authentication → Get Started → enable Anonymous Sign-In.`;
  }
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return `Anonymous Sign-In is disabled in Firebase Console for "${firebaseConfig.projectId}". Enable it under Authentication → Sign-in method → Anonymous.`;
  }
  return err?.message || 'Firebase authentication failed.';
};

/**
 * Ensures a silent Firebase Auth session exists before any Firestore or Storage
 * operation executes, avoiding login screens while satisfying request.auth != null.
 */
export const ensureFirebaseAuth = () => {
  if (!isFirebaseConfigured || !auth) {
    return Promise.resolve({
      authenticated: false,
      uid: null,
      error: initError || 'Firebase environment variables are not configured.',
    });
  }

  if (auth.currentUser) {
    return Promise.resolve({
      authenticated: true,
      uid: auth.currentUser.uid,
      error: null,
    });
  }

  if (authInitPromise) return authInitPromise;

  authInitPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        unsubscribe();
        authErrorMessage = null;
        finish({ authenticated: true, uid: user.uid, error: null });
      } else {
        unsubscribe();
        signInAnonymously(auth)
          .then((cred) => {
            authErrorMessage = null;
            finish({ authenticated: true, uid: cred.user.uid, error: null });
          })
          .catch((err) => {
            authErrorMessage = formatAuthError(err);
            authInitPromise = null;
            finish({ authenticated: false, uid: null, error: authErrorMessage });
          });
      }
    });
  });

  return authInitPromise;
};

export const getFirebaseStatus = () => ({
  isConfigured: isFirebaseConfigured,
  projectId: firebaseConfig.projectId || null,
  storageBucket: firebaseConfig.storageBucket || null,
  initError,
  authError: authErrorMessage,
  missingKeys,
});

export { app, auth, db, storage, analytics };

