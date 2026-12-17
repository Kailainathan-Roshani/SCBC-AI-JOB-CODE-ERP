import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

const e = import.meta.env;
const app = initializeApp({
  apiKey: e.VITE_FIREBASE_API_KEY || 'demo-key',
  authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: e.VITE_FIREBASE_PROJECT_ID || 'demo-itfp',
  storageBucket: e.VITE_FIREBASE_STORAGE_BUCKET || 'demo-itfp.appspot.com',
  appId: e.VITE_FIREBASE_APP_ID,
});
export const db = getFirestore(app);
export const storage = getStorage(app);
if (e.VITE_USE_EMULATORS === 'true') {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectStorageEmulator(storage, 'localhost', 9199);
}
