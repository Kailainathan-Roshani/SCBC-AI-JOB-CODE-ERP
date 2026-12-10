import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  isStandaloneAuthEnabled,
  mapAuthError,
  validateCURUserAccess,
} from '../auth/standaloneAuth.js';
import { auth, db, isFirebaseConfigured } from '../firebase.js';

const standaloneEnabled = isStandaloneAuthEnabled();

const AuthContext = createContext({
  user: null,
  role: null,
  profile: null,
  loading: true,
  error: '',
  isStandaloneAuth: false,
  signIn: null,
  signOut: null,
});

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    role: null,
    profile: null,
    loading: Boolean(isFirebaseConfigured && auth && db),
    error: '',
  });

  const mountedRef = useRef(true);
  const seqRef = useRef(0);
  const manualAuthInFlightRef = useRef(false);
  const pendingRejectionRef = useRef('');

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const verifyUserProfile = useCallback(async (firebaseUser) => {
    if (typeof firebaseUser?.getIdToken === 'function') {
      await firebaseUser.getIdToken();
    }
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    const profile = snap.exists() ? snap.data() : null;
    const check = validateCURUserAccess(profile, { standalone: standaloneEnabled });

    if (check.allowed) {
      return {
        rejected: false,
        reason: '',
        nextState: {
          user: firebaseUser,
          role: check.role,
          profile,
          loading: false,
          error: '',
        },
      };
    }

    return {
      rejected: true,
      reason: check.reason,
      nextState: {
        user: standaloneEnabled ? null : firebaseUser,
        role: null,
        profile: standaloneEnabled ? null : profile,
        loading: false,
        error: check.reason,
      },
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setState({ user: null, role: null, profile: null, loading: false, error: '' });
      return undefined;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active || manualAuthInFlightRef.current) return;

      if (!firebaseUser) {
        const rejection = pendingRejectionRef.current;
        pendingRejectionRef.current = '';
        setState({
          user: null,
          role: null,
          profile: null,
          loading: false,
          error: rejection,
        });
        return;
      }

      const seq = ++seqRef.current;
      try {
        const result = await verifyUserProfile(firebaseUser);
        if (!active || seq !== seqRef.current) return;

        if (result.rejected && standaloneEnabled) {
          pendingRejectionRef.current = result.reason;
          setState(result.nextState);
          await firebaseSignOut(auth).catch(() => {});
          return;
        }

        pendingRejectionRef.current = '';
        setState(result.nextState);
      } catch (err) {
        if (!active || seq !== seqRef.current) return;
        const msg = mapAuthError(err);

        if (standaloneEnabled) {
          pendingRejectionRef.current = msg;
          setState({
            user: null,
            role: null,
            profile: null,
            loading: false,
            error: msg,
          });
          await firebaseSignOut(auth).catch(() => {});
        } else {
          setState({
            user: firebaseUser,
            role: null,
            profile: null,
            loading: false,
            error: msg,
          });
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [verifyUserProfile]);

  // TEMPORARY standalone Email/Password sign-in; disabled when standaloneEnabled is false.
  const signIn = useCallback(
    async (email, password) => {
      if (!standaloneEnabled) {
        return {
          ok: false,
          error: 'Standalone authentication is disabled. Sign in through the Unified 35-Module Portal.',
        };
      }
      if (!isFirebaseConfigured || !auth || !db) {
        return {
          ok: false,
          error: 'Firebase is not configured. Provide valid VITE_FIREBASE_* values in .env.',
        };
      }

      manualAuthInFlightRef.current = true;
      pendingRejectionRef.current = '';
      const seq = ++seqRef.current;

      if (mountedRef.current) {
        setState((prev) => ({ ...prev, error: '' }));
      }

      try {
        const credential = await signInWithEmailAndPassword(
          auth,
          String(email ?? '').trim(),
          String(password ?? ''),
        );
        const result = await verifyUserProfile(credential.user);
        if (seq !== seqRef.current) {
          return { ok: false, error: 'Authentication check was superseded.' };
        }

        if (result.rejected) {
          pendingRejectionRef.current = result.reason;
          if (mountedRef.current) setState(result.nextState);
          await firebaseSignOut(auth).catch(() => {});
          return { ok: false, error: result.reason };
        }

        pendingRejectionRef.current = '';
        if (mountedRef.current) setState(result.nextState);
        return { ok: true, error: '' };
      } catch (err) {
        const msg = mapAuthError(err);
        if (auth.currentUser) {
          pendingRejectionRef.current = msg;
          await firebaseSignOut(auth).catch(() => {});
        }
        if (mountedRef.current) {
          setState({
            user: null,
            role: null,
            profile: null,
            loading: false,
            error: msg,
          });
        }
        return { ok: false, error: msg };
      } finally {
        manualAuthInFlightRef.current = false;
      }
    },
    [verifyUserProfile],
  );

  // TEMPORARY standalone sign-out; disabled when standaloneEnabled is false.
  const signOut = useCallback(async () => {
    if (!standaloneEnabled || !auth) return;
    manualAuthInFlightRef.current = true;
    pendingRejectionRef.current = '';
    seqRef.current += 1;

    try {
      await firebaseSignOut(auth);
    } finally {
      manualAuthInFlightRef.current = false;
      if (mountedRef.current) {
        setState({ user: null, role: null, profile: null, loading: false, error: '' });
      }
    }
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      isStandaloneAuth: standaloneEnabled,
      signIn: standaloneEnabled ? signIn : null,
      signOut: standaloneEnabled ? signOut : null,
    }),
    [state, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
