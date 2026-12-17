import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { subscribeToApplications } from '../services/itfdService';

export function useItfdApplications() {
  const { authReady, user, isFirebaseConfigured } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!authReady) return undefined;

    if (!isFirebaseConfigured || !user?.uid) {
      setApplications([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToApplications({
      user,
      onData: (items) => {
        setApplications(items);
        setLoading(false);
      },
      onError: (err) => {
        setError(err.message);
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [authReady, user, isFirebaseConfigured]);

  return { applications, loading, error };
}
