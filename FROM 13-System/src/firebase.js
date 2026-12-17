import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FB_API_KEY ||
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "",
  authDomain:
    import.meta.env.VITE_FB_AUTH_DOMAIN ||
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "",
  projectId:
    import.meta.env.VITE_FB_PROJECT_ID ||
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    "",
  storageBucket:
    import.meta.env.VITE_FB_STORAGE_BUCKET ||
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "",
  messagingSenderId:
    import.meta.env.VITE_FB_SENDER_ID ||
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    "",
  appId:
    import.meta.env.VITE_FB_APP_ID ||
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "",
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.startsWith("your-") &&
    !firebaseConfig.projectId.startsWith("your-")
);

const app = firebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;
export default app;
