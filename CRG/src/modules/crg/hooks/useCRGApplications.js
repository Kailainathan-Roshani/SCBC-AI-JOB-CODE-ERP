import { useEffect, useState } from "react";
import { subscribeApplications } from "../services/crgService.js";

export default function useCRGApplications(user) {
  const [state, setState] = useState({
    apps: [],
    loading: true,
    error: "",
  });

  useEffect(() => {
    if (!user?.uid || !user?.role) {
      setState({
        apps: [],
        loading: false,
        error: "Firebase staff authentication is required.",
      });
      return undefined;
    }

    setState((s) => ({
      ...s,
      loading: true,
      error: "",
    }));

    return subscribeApplications(
      user,
      (apps) => {
        setState({
          apps,
          loading: false,
          error: "",
        });
      },
      (err) => {
        console.error("CRG Firestore Error:", err);

        setState({
          apps: [],
          loading: false,
          error:
            err.code === "permission-denied"
              ? "Permission denied."
              : `Could not load applications (${err.code || "unknown"}).`,
        });
      },
    );
  }, [user?.uid, user?.role]);

  return state;
}
