// Reuse the existing SCBC ERP Firebase app, Auth, Firestore, and Storage instances.
export { auth, db, storage } from '../../../firebase.js';
export const isFirebaseConfigured = true;
export const firebaseInitError = null;
