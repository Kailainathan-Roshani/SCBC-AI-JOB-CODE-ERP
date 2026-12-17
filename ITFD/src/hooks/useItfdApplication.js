import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { subscribeToApplication } from '../services/itfdService';

export function useItfdApplication(applicationId) {
  const { authReady, user, isFirebaseConfigured } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(Boolean(applicationId));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!applicationId) {
      setApplication(null);
      setLoading(false);
      return undefined;
    }
    if (!authReady) return undefined;

    if (!isFirebaseConfigured || !user?.uid) {
      setApplication(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToApplication({
      applicationId,
      onData: (item) => {
        setApplication(item);
        setLoading(false);
      },
      onError: (err) => {
        setError(err.message);
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [applicationId, authReady, user, isFirebaseConfigured]);

  return { application, loading, error };
}
