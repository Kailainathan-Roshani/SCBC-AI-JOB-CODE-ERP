import { useEffect, useState } from 'react';
import { ctrRepository } from '../services/ctrRepository';

export function useCTRActivity(applicationId = null) {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = ctrRepository.subscribeActivity(
      { applicationId },
      (entries) => {
        setActivity(entries);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || 'Unable to load activity log.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [applicationId]);

  return {
    activity,
    loading,
    error,
  };
}
