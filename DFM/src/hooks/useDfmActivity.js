import { useEffect, useState } from 'react';
import { formatDfmError, isFirebaseConfigured, isPermissionDeniedError } from '../firebase/firebaseConfig.js';
import { subscribeDfmActivity } from '../services/dfmActivityService.js';

export function useDfmActivity(user, maxEntries = 100) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && user && !user.isDevPreview));
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !user || user.isDevPreview) {
      setActivities([]);
      setLoading(false);
      setError(null);
      setPermissionDenied(false);
      return undefined;
    }

    setLoading(true);
    setError(null);
    setPermissionDenied(false);

    const unsubscribe = subscribeDfmActivity(
      user,
      maxEntries,
      (items) => {
        setActivities(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setLoading(false);
        setPermissionDenied(isPermissionDeniedError(err));
        setError(formatDfmError(err));
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [user, maxEntries]);

  return { activities, loading, error, permissionDenied };
}
