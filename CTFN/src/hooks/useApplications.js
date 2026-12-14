import { useCallback, useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured } from '../firebase/firebaseConfig';
import { listAllApplications, subscribeAllApplications } from '../services/firestoreService';

export function useApplications() {
  const firebaseConfigured = isFirebaseConfigured();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(() => firebaseConfigured);
  const [error, setError] = useState(() =>
    firebaseConfigured
      ? ''
      : 'Firebase environment variables are not configured. Connect your .env file to load Firestore records.'
  );

  useEffect(() => {
    if (!firebaseConfigured) return undefined;

    const unsubscribe = subscribeAllApplications(
      (records) => {
        setApplications(records);
        setLoading(false);
        setError('');
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firebaseConfigured]);

  const refresh = useCallback(async () => {
    if (!firebaseConfigured) return;
    setLoading(true);
    try {
      const records = await listAllApplications();
      setApplications(records);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [firebaseConfigured]);

  const stats = useMemo(() => {
    const counts = {
      total: applications.length,
      draft: 0,
      submitted: 0,
      pending: 0,
      completed: 0,
    };
    for (const app of applications) {
      if (app.statusLabel === 'Draft') counts.draft += 1;
      else if (app.statusLabel === 'Pending') counts.pending += 1;
      else if (app.statusLabel === 'Submitted') counts.submitted += 1;
      else if (app.statusLabel === 'Completed') counts.completed += 1;
    }
    return counts;
  }, [applications]);

  const latestDraft = useMemo(
    () => applications.find((app) => app.statusLabel === 'Draft') || null,
    [applications]
  );

  return {
    firebaseConfigured,
    applications,
    stats,
    latestDraft,
    loading,
    error,
    refresh,
  };
}
