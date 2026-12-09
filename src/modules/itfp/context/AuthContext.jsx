import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/firebase.js';

const AuthContext = createContext({ user: null, role: null, profile: null, loading: true });
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, role: null, profile: null, loading: Boolean(isFirebaseConfigured && auth && db) });
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) { setState({ user: null, role: null, profile: null, loading: false }); return; }
    return onAuthStateChanged(auth, async (user) => {
      if (!user) { setState({ user: null, role: null, profile: null, loading: false }); return; }
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        const profile = snap.exists() ? snap.data() : null;
        const valid = profile && profile.active !== false && ['staff', 'admin'].includes(profile.role);
        setState({ user, role: valid ? profile.role : null, profile, loading: false });
      } catch {
        setState({ user, role: null, profile: null, loading: false });
      }
    });
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);