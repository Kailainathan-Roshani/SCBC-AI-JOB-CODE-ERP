import React, { createContext, useContext, useEffect, useState } from 'react';
import { firebaseStatus } from '../firebase';
import { signOutScbcSession, subscribeToScbcAuth } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(firebaseStatus.isConfigured);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!firebaseStatus.isConfigured) {
      setAuthLoading(false);
      setCurrentUser(null);
      return undefined;
    }

    const unsubscribe = subscribeToScbcAuth(
      (user) => {
        setCurrentUser(user);
        setAuthError(null);
        setAuthLoading(false);
      },
      (err) => {
        setAuthError(err?.message || 'SCBC auth listener error.');
        setAuthLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const value = {
    currentUser,
    isAuthenticated: Boolean(currentUser),
    authLoading,
    authError,
    firebaseStatus,
    signOut: signOutScbcSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
