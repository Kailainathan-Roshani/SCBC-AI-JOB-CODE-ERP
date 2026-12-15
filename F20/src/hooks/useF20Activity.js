import { useEffect, useState } from 'react';
import { subscribeActivity } from '../services/f20Service.js';

export default function useF20Activity(user) {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  useEffect(() => {
    if (!user?.role) return undefined;
    setState((s) => ({ ...s, loading: true, error: "" }));
    return subscribeActivity(
      user,
      (items) => setState({ items, loading: false, error: "" }),
      (err) =>
        setState({
          items: [],
          loading: false,
          error:
            err.code === "permission-denied"
              ? "You do not have permission to view activity history."
              : "Could not load activity history.",
        }),
    );
  }, [user?.uid, user?.role]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}
