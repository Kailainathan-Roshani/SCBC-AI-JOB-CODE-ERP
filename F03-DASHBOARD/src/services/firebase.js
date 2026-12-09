import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const env = import.meta.env;
const useEmulator = env.VITE_USE_EMULATOR === 'true';

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const looksFilled = (v) => Boolean(v) && !String(v).startsWith('your_');

// The emulator only needs a project id; the cloud needs the full config.
export const isFirebaseConfigured = useEmulator
  ? true
  : ['apiKey', 'projectId', 'appId'].every((k) => looksFilled(config[k]));

export const usingEmulator = useEmulator;

let db = null;
if (isFirebaseConfigured) {
  const app = initializeApp(useEmulator ? { projectId: config.projectId || 'demo-f03', apiKey: 'demo' } : config);
  db = getFirestore(app);
  if (useEmulator) connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
export { db };

export const NOT_CONFIGURED_MESSAGE =
  'Firebase is not configured. Copy .env.example to .env, fill in your Firebase project values, then restart the dev server.';
