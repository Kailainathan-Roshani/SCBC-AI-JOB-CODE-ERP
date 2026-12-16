import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase/firebase.js";

const testingEnabled =
  import.meta.env.VITE_F20_SHARED_TESTING === "true";

const AuthContext = createContext({
  user: null,
  role: null,
  profile: null,
  loading: true,
});

let pendingSignIn = null;

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    role: null,
    profile: null,
    loading: Boolean(isFirebaseConfigured && auth && db),
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setState({
        user: null,
        role: null,
        profile: null,
        loading: false,
      });
      return undefined;
    }

    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        if (testingEnabled) {
          try {
            if (!pendingSignIn) {
              pendingSignIn = signInAnonymously(auth)
                .finally(() => {
                  pendingSignIn = null;
                });
            }

            await pendingSignIn;
            console.log("F20 automatic authentication successful");
          } catch (error) {
            console.error("F20 authentication failed:", error);

            if (active) {
              setState({
                user: null,
                role: null,
                profile: null,
                loading: false,
              });
            }
          }

          return;
        }

        setState({
          user: null,
          role: null,
          profile: null,
          loading: false,
        });
        return;
      }

      try {
        console.log("F20 Current UID:", user.uid);
    if (testingEnabled && user.isAnonymous) {
  if (active) {
    setState({
      user,
      role: "staff",
      profile: {
        name: "F20 Demo User",
        role: "staff",
        active: true
      },
      loading: false
    });
  }
  return;
}

const snap = await getDoc(doc(db, "users", user.uid));
        const profile = snap.exists() ? snap.data() : null;

        const valid =
          profile &&
          profile.active !== false &&
          ["staff", "admin"].includes(profile.role);

        if (active) {
          setState({
            user,
            role: valid ? profile.role : null,
            profile,
            loading: false,
          });
        }
      } catch (error) {
        console.error("F20 profile check failed:", error);

        if (active) {
          setState({
            user,
            role: null,
            profile: null,
            loading: false,
          });
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={state}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
