import { useEffect, useMemo, useState } from 'react';
import {
  formatFirebaseError,
  isFirebaseConfigured,
  isPermissionDeniedError,
} from '../firebase.js';
import { subscribeApplications } from '../services/applicationService.js';
import { computeDashboardMetrics } from '../utils/normalize.js';

export function useApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setApplications([]);
      setLoading(false);
      setError(null);
      setIsPermissionDenied(false);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeApplications(
      (items) => {
        setApplications(items);
        setLoading(false);
        setError(null);
        setIsPermissionDenied(false);
      },
      (err) => {
        setLoading(false);
        setIsPermissionDenied(isPermissionDeniedError(err));
        setError(formatFirebaseError(err));
      }
    );

    return unsubscribe;
  }, []);

  const metrics = useMemo(
    () => computeDashboardMetrics(applications),
    [applications]
  );

  return {
    applications,
    metrics,
    loading,
    error,
    isPermissionDenied,
  };
}
