import { useEffect, useState } from 'react';
import { subscribeApplication, subscribeApplicationActivity } from '../services/curService.js';

export default function useCURApplication(id, user) {
  const [state, setState] = useState({
    app: undefined,
    activity: [],
    loading: true,
    error: '',
  });

  useEffect(() => {
    if (!id || !user?.role) {
      setState({ app: undefined, activity: [], loading: false, error: '' });
      return undefined;
    }

    setState({ app: undefined, activity: [], loading: true, error: '' });

    const onErr = (err) =>
      setState((prev) => ({
        ...prev,
        loading: false,
        error:
          err?.code === 'permission-denied'
            ? 'You do not have access to this CUR application.'
            : err?.message || 'Could not load the CUR application.',
      }));

    const offApp = subscribeApplication(
      id,
      (app) => setState((prev) => ({ ...prev, app, loading: false, error: '' })),
      onErr,
    );

    const offActivity = subscribeApplicationActivity(
      id,
      user,
      (activity) => setState((prev) => ({ ...prev, activity })),
      () => {},
    );

    return () => {
      offApp();
      offActivity();
    };
  }, [id, user?.uid, user?.role]);

  return state;
}
