import { useState, useEffect, useCallback } from 'react';
import { isFirebaseConfigured } from '../firebase/firebase';
import { subscribeToCollection, listCollection } from '../firebase/firestore';

export function useRealtimeCollection(collectionName, options = {}) {
  const { orderField = 'createdAt', orderDirection = 'desc', maxResults } = options;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setData([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError('');

    const unsubscribe = subscribeToCollection(
      collectionName,
      (rows) => {
        setData(rows);
        setLoading(false);
        setError('');
      },
      (err) => {
        setError(err?.message || `Failed to subscribe to ${collectionName}.`);
        setLoading(false);
      },
      { orderField, orderDirection, maxResults }
    );

    return () => unsubscribe();
  }, [collectionName, orderField, orderDirection, maxResults]);

  const refresh = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    setLoading(true);
    try {
      const rows = await listCollection(collectionName, {
        orderField,
        orderDirection,
        maxResults,
      });
      setData(rows);
      setError('');
    } catch (err) {
      setError(err?.message || `Failed to load ${collectionName}.`);
    } finally {
      setLoading(false);
    }
  }, [collectionName, orderField, orderDirection, maxResults]);

  return { data, loading, error, refresh };
}
