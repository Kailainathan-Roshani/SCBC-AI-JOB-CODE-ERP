import { useCallback, useEffect, useState } from 'react';
import { firebaseStatus } from '../firebase';
import { fetchApplicationActivity } from '../services/activityService';
import { subscribeApplicationById } from '../services/applicationService';

export function useApplicationDetail(applicationId) {
  const [application, setApplication] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(Boolean(applicationId) && firebaseStatus.isConfigured);
  const [activityLoading, setActivityLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activityError, setActivityError] = useState(null);

  const loadActivity = useCallback(async () => {
    if (!applicationId || !firebaseStatus.isConfigured) return;
    setActivityLoading(true);
    try {
      const items = await fetchApplicationActivity(applicationId);
      setActivity(items);
      setActivityError(null);
    } catch (err) {
      setActivityError(err);
    } finally {
      setActivityLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    if (!applicationId || !firebaseStatus.isConfigured) {
      setLoading(false);
      setApplication(null);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeApplicationById(
      applicationId,
      (data) => {
        setApplication(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    loadActivity();

    return () => unsubscribe();
  }, [applicationId, loadActivity]);

  return {
    application,
    activity,
    loading,
    activityLoading,
    error,
    activityError,
    refreshActivity: loadActivity,
  };
}
