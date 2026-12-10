import { useEffect, useState } from 'react';
import { subscribeAllActivity } from '../services/curService.js';

export default function useCURActivity(user) {
  const [state, setState] = useState({ items: [], loading: true, error: '' });

  useEffect(() => {
    if (!user?.role) {
      setState({ items: [], loading: false, error: '' });
      return undefined;
    }

    setState((prev) => ({ ...prev, loading: true, error: '' }));
    return subscribeAllActivity(
      user,
      (items) => setState({ items, loading: false, error: '' }),
      (err) =>
        setState({
          items: [],
          loading: false,
          error:
            err?.code === 'permission-denied'
              ? 'You do not have permission to view CUR activity history.'
              : err?.message || 'Could not load CUR activity history.',
        }),
    );
  }, [user?.uid, user?.role]);

  return state;
}
