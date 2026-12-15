import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

import {
  auth,
  firebaseInitializationError,
  firebaseProjectId,
  isFirebaseConfigured,
  missingFirebaseKeys,
} from '../firebase.js';

const AuthContext = createContext(null);

const testingEnabled =
  import.meta.env.VITE_ITFB_SHARED_TESTING === 'true';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [authLoading, setAuthLoading] = useState(
    Boolean(isFirebaseConfigured && auth)
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        if (firebaseUser) {
          setUser(firebaseUser);
          setAuthError(null);
          setAuthLoading(false);
          return;
        }

        setUser(null);

        if (!testingEnabled) {
          setAuthLoading(false);
          return;
        }

        setAuthLoading(true);

        try {
          await signInAnonymously(auth);
          console.log('ITFB automatic authentication successful');
        } catch (error) {
          setAuthError(error.message);
          setAuthLoading(false);
          console.error('ITFB authentication failed:', error);
        }
      },
      (error) => {
        setUser(null);
        setAuthError(error.message);
        setAuthLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    authLoading,
    authError,
    isFirebaseConfigured,
    missingFirebaseKeys,
    firebaseProjectId,
    firebaseInitializationError,
    authIntegrationMode: testingEnabled
      ? 'shared-testing'
      : 'scbc-portal-ready',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return ctx;
}
