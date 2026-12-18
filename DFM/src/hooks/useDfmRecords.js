import { useEffect, useMemo, useState } from 'react';
import { formatDfmError, isFirebaseConfigured, isPermissionDeniedError } from '../firebase/firebaseConfig.js';
import { subscribeDfmRecords } from '../services/dfmService.js';
import { computeDashboardKpis } from '../utils/workflow.js';

export function useDfmRecords(user) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && user && !user.isDevPreview));
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !user || user.isDevPreview) {
      setRecords([]);
      setLoading(false);
      setError(null);
      setPermissionDenied(false);
      return undefined;
    }

    setLoading(true);
    setError(null);
    setPermissionDenied(false);

    const unsubscribe = subscribeDfmRecords(
      user,
      (items) => {
        setRecords(items);
        setLoading(false);
        setError(null);
        setPermissionDenied(false);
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
  }, [user]);

  const kpis = useMemo(() => computeDashboardKpis(records), [records]);

  return { records, kpis, loading, error, permissionDenied };
}
