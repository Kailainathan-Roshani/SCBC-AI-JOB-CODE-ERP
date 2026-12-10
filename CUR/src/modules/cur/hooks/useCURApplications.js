import { useEffect, useState } from 'react';
import { subscribeApplications } from '../services/curService.js';

export default function useCURApplications(user) {
  const [state, setState] = useState({ apps: [], loading: true, error: '' });

  useEffect(() => {
    if (!user?.role) {
      setState({ apps: [], loading: false, error: '' });
      return undefined;
    }

    setState((prev) => ({ ...prev, loading: true, error: '' }));
    return subscribeApplications(
      user,
      (apps) => setState({ apps, loading: false, error: '' }),
      (err) =>
        setState({
          apps: [],
          loading: false,
          error:
            err?.code === 'permission-denied'
              ? 'You do not have permission to view CUR applications.'
              : err?.message || 'Could not load CUR applications.',
        }),
    );
  }, [user?.uid, user?.role]);

  return state;
}
