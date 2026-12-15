import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

const env = import.meta.env || {};
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const missing = Object.entries(config).filter(([, v]) => !v).map(([k]) => k);
export const isFirebaseConfigured = missing.length === 0;

if (!isFirebaseConfigured && !env.DEV) {
  throw new Error(`Missing Firebase environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
}

let auth = null;
let db = null;
let storage = null;

if (isFirebaseConfigured) {
  const app = getApps().length ? getApp() : initializeApp(config);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);

  if (
    env.VITE_USE_FIREBASE_EMULATORS === "true" &&
    !globalThis.__F20_EMULATORS_CONNECTED__
  ) {
    globalThis.__F20_EMULATORS_CONNECTED__ = true;
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    connectStorageEmulator(storage, "127.0.0.1", 9199);
  }
} else if (env.DEV) {
  console.warn(
    `[F20] Missing Firebase env vars (${missing.join(", ")}). Firebase features are unavailable until .env is configured.`,
  );
}
export { auth, db, storage };
