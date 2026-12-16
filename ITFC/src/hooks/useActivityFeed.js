import { useEffect, useState } from 'react';
import { firebaseStatus } from '../firebase';
import { subscribeRecentActivity } from '../services/activityService';

export function useActivityFeed(maxItems = 100) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(firebaseStatus.isConfigured);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!firebaseStatus.isConfigured) {
      setLoading(false);
      setActivities([]);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeRecentActivity(
      maxItems,
      (items) => {
        setActivities(items);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [maxItems]);

  return {
    activities,
    loading,
    error,
  };
}
