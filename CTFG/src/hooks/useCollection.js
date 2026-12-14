import { useState, useEffect } from 'react';
import { subscribeCollection } from '../services/firebase/firestoreHelpers';

export const useCollection = (collectionName, options = {}) => {
  const { orderField = 'createdAt', orderDirection = 'desc' } = options;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeCollection(
      collectionName,
      { orderField, orderDirection },
      (rows) => {
        setData(rows);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || `Failed to load ${collectionName}.`);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionName, orderField, orderDirection]);

  return { data, loading, error };
};

