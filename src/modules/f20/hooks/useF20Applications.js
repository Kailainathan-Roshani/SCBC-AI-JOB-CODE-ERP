import { useEffect, useState } from 'react';
import { subscribeApplications } from '../services/f20Service.js';

export default function useF20Applications(user) {
  const [state, setState] = useState({ apps: [], loading: true, error: "" });
  useEffect(() => {
    if (!user?.role) return undefined;
    setState((s) => ({ ...s, loading: true, error: "" }));
    return subscribeApplications(
      user,
      (apps) => setState({ apps, loading: false, error: "" }),
      (err) =>
        setState({
          apps: [],
          loading: false,
          error:
            err.code === "permission-denied"
              ? "You do not have permission to view F20 applications."
              : "Could not load F20 applications.",
        }),
    );
  }, [user?.uid, user?.role]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}
