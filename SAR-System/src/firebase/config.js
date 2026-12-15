import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function isValidEnvValue(value) {
  return Boolean(
    value &&
      typeof value === 'string' &&
      value.trim() !== '' &&
      !value.includes('your_api_key') &&
      !value.includes('your_project_id') &&
      !value.includes('your_sender_id') &&
      !value.includes('your_app_id')
  );
}

export const isFirebaseConfigured = Boolean(
  isValidEnvValue(firebaseConfig.apiKey) &&
    isValidEnvValue(firebaseConfig.projectId) &&
    isValidEnvValue(firebaseConfig.appId)
);

let db = null;

if (isFirebaseConfigured) {
  try {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    db = getFirestore(app);
  } catch (err) {
    console.warn('Firestore initialization fell back to Local Demo Mode:', err);
    db = null;
  }
}

export { db };
