import {
  onAuthStateChanged,
  signInAnonymously,
  signOut as firebaseSignOut,
} from "firebase/auth";

import { auth, firebaseStatus } from "../firebase";

const demoMode =
  import.meta.env.VITE_ITFC_SHARED_TESTING === "true";

export function subscribeToScbcAuth(onChange, onError) {
  if (!firebaseStatus.isConfigured || !auth) {
    onChange(null);
    return () => {};
  }

  return onAuthStateChanged(
    auth,
    async (user) => {
      if (!user) {
        if (demoMode) {
          try {
            await signInAnonymously(auth);
          } catch (error) {
            onError?.(error);
          }
          return;
        }

        onChange(null);
        return;
      }

      console.log("ITFC Firebase UID:", user.uid);

      onChange({
        uid: user.uid,
        email: user.email || null,
        displayName: user.displayName || user.email || "ITFC Demo User",
        emailVerified: user.emailVerified,
        photoURL: user.photoURL || null,
        isAnonymous: user.isAnonymous,
      });
    },
    (error) => onError?.(error)
  );
}

export async function signOutScbcSession() {
  if (!auth) return;
  await firebaseSignOut(auth);
}
