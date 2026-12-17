import { useEffect, useState } from 'react';
import { ctrRepository } from '../services/ctrRepository';

export function useCTRApplication(applicationId) {
  const [application, setApplication] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(Boolean(applicationId));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!applicationId) {
      setApplication(null);
      setActivity([]);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);

    const unsubApp = ctrRepository.subscribeApplicationById(
      applicationId,
      (record) => {
        setApplication(record);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || 'Unable to load application.');
        setLoading(false);
      }
    );

    const unsubActivity = ctrRepository.subscribeActivity(
      { applicationId },
      (entries) => setActivity(entries),
      () => {}
    );

    return () => {
      unsubApp();
      unsubActivity();
    };
  }, [applicationId]);

  return {
    application,
    activity,
    loading,
    error,
  };
}
