import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase/firebase.js";

const AuthContext = createContext({
  user: null,
  role: null,
  profile: null,
  loading: true,
});

export function AuthProvider({ children, hostUser = null }) {
  const [state, setState] = useState({
    user: null,
    role: null,
    profile: null,
    loading: Boolean(isFirebaseConfigured && auth && db),
  });

  useEffect(() => {
    if (hostUser) return undefined;

    if (!isFirebaseConfigured || !auth || !db) {
      setState({ user: null, role: null, profile: null, loading: false });
      return undefined;
    }

    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ user: null, role: null, profile: null, loading: false });
        return;
      }

      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const profile = snap.exists() ? snap.data() : null;
                console.log("F20 AUTH CHECK:", {
          uid: user.uid,
          documentExists: snap.exists(),
          role: profile?.role,
          active: profile?.active,
        });
        const valid =
          profile &&
          profile.active !== false &&
          ["staff", "admin"].includes(profile.role);

        setState({
          user,
          role: valid ? profile.role : null,
          profile,
          loading: false,
        });
      } catch (error) {
        console.error("F20 user profile check failed:", error);
        setState({ user, role: null, profile: null, loading: false });
      }
    });
  }, [hostUser]);

  // Dashboard already logged the user in, so use that user directly.
  const hostState = useMemo(() => {
    if (!hostUser) return null;
    const valid =
      hostUser.active !== false && ["staff", "admin"].includes(hostUser.role);
    return {
      user: {
        uid: hostUser.uid,
        email: hostUser.email || "",
        displayName: hostUser.name || hostUser.displayName || "",
      },
      role: valid ? hostUser.role : null,
      profile: hostUser,
      loading: false,
    };
  }, [hostUser]);

  return (
    <AuthContext.Provider value={hostState || state}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);