import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { DFM_COLLECTIONS, ROLES } from '../constants/dfmConstants.js';
import {
  auth,
  db,
  getDevPreviewRole,
  isFirebaseConfigured,
} from '../firebase/firebaseConfig.js';
import { formatActorLabel } from '../utils/formatters.js';

const AuthContext = createContext({
  user: null,
  role: null,
  profile: null,
  loading: false,
  isDevPreview: false,
  isAuthorized: false,
  setDevPreviewRole: () => {},
});

function buildSafeProfile(rawProfile, role) {
  const displayName = formatActorLabel(rawProfile?.displayName || rawProfile?.name, role);
  return {
    role,
    displayName,
    active: rawProfile?.active !== false,
  };
}

/**
 * Shared SCBC Authentication Provider.
 * - Accepts optional `externalAuth` when mounted inside the Unified 35-Module Portal.
 * - Never grants staff or admin roles to anonymous Firebase users.
 * - In local DEV mode with no active Firebase user, supplies an isolated preview session
 *   so the DFM Dashboard opens directly without a separate login page.
 *   Production builds NEVER enable the dev preview session.
 */
export function AuthProvider({ children, externalAuth = null }) {
  const [fbState, setFbState] = useState(() => ({
    user: null,
    role: null,
    profile: null,
    loading: Boolean(!externalAuth && isFirebaseConfigured && auth && db),
    authError: null,
  }));

  const [devRole, setDevRole] = useState(() => getDevPreviewRole() || ROLES.STAFF);

  useEffect(() => {
    if (externalAuth) return undefined;
    if (!isFirebaseConfigured || !auth || !db) return undefined;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (import.meta.env.VITE_DFM_DEMO_MODE === 'true') {
          try {
            await signInAnonymously(auth);
          } catch (err) {
            setFbState({
              user: null,
              role: null,
              profile: null,
              loading: false,
              authError: err.message,
            });
          }
          return;
        }
        setFbState({ user: null, role: null, profile: null, loading: false, authError: null });
        return;
      }

      // Security requirement: NEVER automatically grant staff/admin access to anonymous users.
      if (fbUser.isAnonymous &&
          import.meta.env.VITE_DFM_DEMO_MODE === 'true') {
        const profile = {
          role: ROLES.STAFF,
          displayName: 'DFM Demo Officer',
          active: true,
        };

        setFbState({
          user: {
            uid: fbUser.uid,
            ...profile,
          },
          role: ROLES.STAFF,
          profile,
          loading: false,
          authError: null,
        });
        return;
      }

      if (fbUser.isAnonymous) {
        setFbState({
          user: null,
          role: null,
          profile: null,
          loading: false,
          authError: 'Anonymous sessions are not permitted to access DFM records.',
        });
        return;
      }

      try {
        const snap = await getDoc(doc(db, DFM_COLLECTIONS.USERS, fbUser.uid));
        if (!snap.exists()) {
          setFbState({
            user: null,
            role: null,
            profile: null,
            loading: false,
            authError: 'Your account profile is not yet authorized for the DFM module.',
          });
          return;
        }

        const data = snap.data();
        const role = data?.role;
        const isActive = data?.active !== false;
        const isValidRole = role === ROLES.STAFF || role === ROLES.ADMIN;

        if (!isActive || !isValidRole) {
          setFbState({
            user: null,
            role: null,
            profile: null,
            loading: false,
            authError: 'Your account does not have an active Staff or Admin role.',
          });
          return;
        }

        const safeProfile = buildSafeProfile(data, role);
        setFbState({
          user: {
            uid: fbUser.uid,
            role,
            displayName: safeProfile.displayName,
            active: true,
          },
          role,
          profile: safeProfile,
          loading: false,
          authError: null,
        });
      } catch {
        setFbState({
          user: null,
          role: null,
          profile: null,
          loading: false,
          authError: 'Unable to verify account permissions.',
        });
      }
    });

    return () => unsubscribe();
  }, [externalAuth]);

  const value = useMemo(() => {
    if (externalAuth) {
      const role = externalAuth.role;
      const isValidRole = role === ROLES.STAFF || role === ROLES.ADMIN;
      const isActive = externalAuth.profile?.active !== false;
      const safeProfile = isValidRole && isActive ? buildSafeProfile(externalAuth.profile, role) : null;
      return {
        user:
          isValidRole && isActive && externalAuth.user?.uid
            ? {
                uid: externalAuth.user.uid,
                role,
                displayName: safeProfile.displayName,
                active: true,
              }
            : null,
        role: isValidRole && isActive ? role : null,
        profile: safeProfile,
        loading: Boolean(externalAuth.loading),
        authError: null,
        isDevPreview: false,
        isAuthorized: Boolean(isValidRole && isActive && externalAuth.user?.uid),
        setDevPreviewRole: () => {},
      };
    }

    // DEV-only direct dashboard test session when no Firebase user is signed in.
    // Never active in production builds and never bypasses Firestore rules.
    const canUseDevPreview =
      Boolean(import.meta.env?.DEV) &&
      !fbState.loading &&
      !fbState.user &&
      !fbState.authError;

    if (canUseDevPreview) {
      const safeRole = devRole === ROLES.ADMIN ? ROLES.ADMIN : ROLES.STAFF;
      const label = safeRole === ROLES.ADMIN ? 'Admin Test Session' : 'Staff Test Session';
      return {
        user: {
          uid: `dev-preview-${safeRole}`,
          role: safeRole,
          displayName: label,
          active: true,
          isDevPreview: true,
        },
        role: safeRole,
        profile: { role: safeRole, displayName: label, active: true },
        loading: false,
        authError: null,
        isDevPreview: true,
        isAuthorized: true,
        setDevPreviewRole: (nextRole) => {
          setDevRole(nextRole === ROLES.ADMIN ? ROLES.ADMIN : ROLES.STAFF);
        },
      };
    }

    return {
      ...fbState,
      isDevPreview: false,
      isAuthorized: Boolean(fbState.user && fbState.role),
      setDevPreviewRole: () => {},
    };
  }, [externalAuth, fbState, devRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
