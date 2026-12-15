import { useCallback, useEffect, useState } from 'react';
import {
  formatFirebaseError,
  isFirebaseConfigured,
  isPermissionDeniedError,
} from '../firebase.js';
import { subscribeApplicationById } from '../services/applicationService.js';
import { fetchApplicationHistory } from '../services/activityService.js';

export function useApplicationDetails(applicationId) {
  const [application, setApplication] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyWarnings, setHistoryWarnings] = useState([]);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && applicationId));
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!isFirebaseConfigured || !applicationId) return;
    setHistoryLoading(true);
    try {
      const result = await fetchApplicationHistory(applicationId);
      setHistory(result.entries);
      setHistoryWarnings(result.warnings);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setHistoryWarnings([formatFirebaseError(err)]);
      } else {
        setHistoryWarnings([err.message || 'Unable to load history records.']);
      }
    } finally {
      setHistoryLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    if (!isFirebaseConfigured || !applicationId) {
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeApplicationById(
      applicationId,
      (docData) => {
        setApplication(docData);
        setLoading(false);
        setError(null);
        setIsPermissionDenied(false);
        loadHistory();
      },
      (err) => {
        setLoading(false);
        setIsPermissionDenied(isPermissionDeniedError(err));
        setError(formatFirebaseError(err));
      }
    );

    return unsubscribe;
  }, [applicationId, loadHistory]);

  return {
    application,
    history,
    historyWarnings,
    loading,
    historyLoading,
    error,
    isPermissionDenied,
    refreshHistory: loadHistory,
  };
}
