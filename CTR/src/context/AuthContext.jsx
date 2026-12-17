import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  getFirebaseConfigDiagnostics,
  getFirebaseInstances,
  isLocalTestSessionAllowed,
} from '../firebase';

const ROLE_STORAGE_KEY = 'scbc_ctr_test_role';

const AuthContext = createContext(null);

function resolveInitialTestRole() {
  try {
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return saved === 'admin' ? 'admin' : 'staff';
  } catch {
    return 'staff';
  }
}

export function AuthProvider({ children, portalUser = null }) {
  const diagnostics = useMemo(() => getFirebaseConfigDiagnostics(), []);
  const { auth, db, initError } = useMemo(() => getFirebaseInstances(), []);

  const [testRole, setTestRole] = useState(resolveInitialTestRole);
  const [authState, setAuthState] = useState(() => {
    if (portalUser) {
      return {
        loading: false,
        user: portalUser,
        error: null,
      };
    }

    if (!diagnostics.isConfigured && isLocalTestSessionAllowed()) {
      const role = resolveInitialTestRole();
      return {
        loading: false,
        user: {
          uid: `local-ctr-${role}`,
          role,
          displayName: role === 'admin' ? 'CTR Reviewer' : 'CTR Officer',
          isAuthorizedTestSession: true,
        },
        error: diagnostics.isPartial ? diagnostics.connectionMessage : null,
      };
    }

    return {
      loading: Boolean(auth),
      user: null,
      error: initError,
    };
  });

  useEffect(() => {
    if (portalUser) {
      setAuthState({
        loading: false,
        user: portalUser,
        error: null,
      });
      return undefined;
    }

    if (!diagnostics.isConfigured || !auth) {
      if (isLocalTestSessionAllowed()) {
        setAuthState({
          loading: false,
          user: {
            uid: `local-ctr-${testRole}`,
            role: testRole,
            displayName: testRole === 'admin' ? 'CTR Reviewer' : 'CTR Officer',
            isAuthorizedTestSession: true,
          },
          error: diagnostics.isPartial ? diagnostics.connectionMessage : null,
        });
      } else {
        setAuthState({
          loading: false,
          user: null,
          error: initError || 'Authorized session required.',
        });
      }
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        if (!firebaseUser) {
          if (import.meta.env.DEV && isLocalTestSessionAllowed() && !diagnostics.useEmulator) {
            try {
              await signInAnonymously(auth);
            } catch (err) {
              setAuthState({
                loading: false,
                user: null,
                error: err.message,
              });
            }
            return;
          }
          if (isLocalTestSessionAllowed() && diagnostics.useEmulator) {
            setAuthState({
              loading: false,
              user: {
                uid: `local-ctr-${testRole}`,
                role: testRole,
                displayName: testRole === 'admin' ? 'CTR Reviewer' : 'CTR Officer',
                isAuthorizedTestSession: true,
              },
              error: null,
            });
            return;
          }

          setAuthState({
            loading: false,
            user: null,
            error:
              'No active authenticated portal session detected. Connect through the authorized portal session to continue.',
          });
          return;
        }

        try {
          const tokenResult = await firebaseUser.getIdTokenResult();
          let resolvedRole = tokenResult?.claims?.role || null;

          if (!resolvedRole && db) {
            const profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
            if (profileSnap.exists()) {
              resolvedRole = profileSnap.data()?.role || null;
            }
          }

          if (!['staff', 'admin'].includes(resolvedRole)) {
            setAuthState({
              loading: false,
              user: null,
              error: 'Your account does not currently have Staff or Admin permissions for CTR.',
            });
            return;
          }

          setAuthState({
            loading: false,
            user: {
              uid: firebaseUser.uid,
              role: resolvedRole,
              displayName: firebaseUser.displayName || (resolvedRole === 'admin' ? 'CTR Reviewer' : 'CTR Officer'),
              isAuthorizedTestSession: false,
            },
            error: null,
          });
        } catch (err) {
          setAuthState({
            loading: false,
            user: null,
            error: err?.message || 'Failed to verify user authorization.',
          });
        }
      },
      (err) => {
        setAuthState({
          loading: false,
          user: null,
          error: err?.message || 'Authentication listener error.',
        });
      }
    );

    return () => unsubscribe();
  }, [auth, db, diagnostics, initError, portalUser, testRole]);

  const switchTestRole = (nextRole) => {
    if (portalUser || (diagnostics.isConfigured && auth?.currentUser)) {
      return;
    }
    const normalized = nextRole === 'admin' ? 'admin' : 'staff';
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
    setTestRole(normalized);
  };

  const canSwitchTestRole =
    !portalUser && isLocalTestSessionAllowed() && (!diagnostics.isConfigured || !auth?.currentUser);

  const value = useMemo(
    () => ({
      ...authState,
      role: authState.user?.role || null,
      isAdmin: authState.user?.role === 'admin',
      isStaff: authState.user?.role === 'staff',
      canSwitchTestRole,
      switchTestRole,
    }),
    [authState, canSwitchTestRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
