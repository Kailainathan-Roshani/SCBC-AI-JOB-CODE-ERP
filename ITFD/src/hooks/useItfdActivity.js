import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { subscribeToActivity } from '../services/itfdService';

export function useItfdActivity({ applicationId = null, maxItems = 250 } = {}) {
  const { authReady, user, isFirebaseConfigured } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!authReady) return undefined;

    if (!isFirebaseConfigured || !user?.uid) {
      setActivities([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToActivity({
      user,
      applicationId,
      maxItems,
      onData: (items) => {
        setActivities(items);
        setLoading(false);
      },
      onError: (err) => {
        setError(err.message);
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [authReady, user, isFirebaseConfigured, applicationId, maxItems]);

  return { activities, loading, error };
}
