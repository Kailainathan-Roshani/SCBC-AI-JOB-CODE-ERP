import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  firebaseInitError,
  isFirebaseConfigured,
  isSharedTesting,
  missingFirebaseEnvKeys,
} from '../firebase';
import { formatFirebaseError } from '../services/firestoreErrors';

const AuthContext = createContext(null);

export function AuthProvider({ children, externalAuth = null }) {
  const [state, setState] = useState({
    authReady: false,
    user: null,
    authError: null,
  });

  useEffect(() => {
    // Allow future unified SCBC Portal to inject AuthContext session directly
    if (externalAuth) {
      setState({
        authReady: true,
        user: externalAuth.user || null,
        authError: externalAuth.authError || null,
      });
      return undefined;
    }

    if (!isFirebaseConfigured || !auth || !db) {
      setState({
        authReady: true,
        user: null,
        authError: firebaseInitError
          ? formatFirebaseError(firebaseInitError)
          : null,
      });
      return undefined;
    }

    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (cancelled) return;

      if (!fbUser) {
        if (isSharedTesting) {
          try {
            await signInAnonymously(auth);
          } catch (err) {
            if (!cancelled) {
              setState({
                authReady: true,
                user: null,
                authError: formatFirebaseError(
                  err,
                  'Failed to initialize anonymous demo authentication.'
                ),
              });
            }
          }
          return;
        }

        // Production mode without standalone login page: wait for unified portal session
        setState({
          authReady: true,
          user: null,
          authError:
            'Production mode requires an authenticated SCBC Portal session (users/{uid}).',
        });
        return;
      }

      if (fbUser.isAnonymous) {
        if (!isSharedTesting) {
          setState({
            authReady: true,
            user: null,
            authError:
              'Anonymous accounts cannot access ITFD production collections.',
          });
          return;
        }

        // Never hardcode an Admin role for anonymous users
        setState({
          authReady: true,
          user: {
            uid: fbUser.uid,
            isAnonymous: true,
            role: 'demo',
            active: true,
            displayName: `Demo Operator (${fbUser.uid.slice(0, 6)})`,
          },
          authError: null,
        });
        return;
      }

      // Production authenticated user: read active status & role from users/{uid}
      try {
        const userDocRef = doc(db, 'users', fbUser.uid);
        const userSnap = await getDoc(userDocRef);

        if (!userSnap.exists()) {
          if (!cancelled) {
            setState({
              authReady: true,
              user: {
                uid: fbUser.uid,
                isAnonymous: false,
                role: 'unassigned',
                active: false,
                displayName: fbUser.displayName || `Officer (${fbUser.uid.slice(0, 6)})`,
              },
              authError:
                'Your SCBC user profile (users/{uid}) was not found. Contact an administrator to activate your account.',
            });
          }
          return;
        }

        const profile = userSnap.data() || {};
        const active = profile.active === true;
        const role = String(profile.role || 'staff').toLowerCase();
        const rawDisplay = profile.displayName || profile.name || fbUser.displayName || '';
        const safeDisplay =
          rawDisplay && !rawDisplay.includes('@')
            ? rawDisplay
            : `${role === 'admin' ? 'Admin' : 'Staff'} (${fbUser.uid.slice(0, 6)})`;

        if (!cancelled) {
          setState({
            authReady: true,
            user: {
              uid: fbUser.uid,
              isAnonymous: false,
              role,
              active,
              displayName: safeDisplay,
            },
            authError: active
              ? null
              : 'Your SCBC user account is inactive. Production access is restricted.',
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            authReady: true,
            user: null,
            authError: formatFirebaseError(
              err,
              'Failed to verify SCBC user profile in Firestore.'
            ),
          });
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [externalAuth]);

  const value = useMemo(
    () => ({
      ...state,
      isFirebaseConfigured,
      missingFirebaseEnvKeys,
      isSharedTesting,
    }),
    [state]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

export default AuthContext;
