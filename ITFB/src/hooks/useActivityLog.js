import { useEffect, useState } from "react";

import {
  formatFirebaseError,
  isFirebaseConfigured,
  isPermissionDeniedError,
} from "../firebase.js";

import { useAuth } from "./useAuth.jsx";
import { subscribeActivityFeed } from "../services/activityService.js";

export function useActivityLog(maxItems = 100) {
  const { user, authLoading, authError } = useAuth();

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setActivities([]);
      setLoading(false);
      setError(null);
      setIsPermissionDenied(false);
      return undefined;
    }

    if (authLoading) {
      setLoading(true);
      return undefined;
    }

    if (!user) {
      setActivities([]);
      setLoading(false);
      setError(authError || "Firebase authentication is required.");
      setIsPermissionDenied(false);
      return undefined;
    }

    setLoading(true);
    setError(null);
    setIsPermissionDenied(false);

    const unsubscribe = subscribeActivityFeed(
      (items) => {
        setActivities(items);
        setLoading(false);
        setError(null);
        setIsPermissionDenied(false);
      },
      (err) => {
        setLoading(false);
        setIsPermissionDenied(isPermissionDeniedError(err));
        setError(formatFirebaseError(err));
      },
      maxItems,
    );

    return unsubscribe;
  }, [maxItems, user, authLoading, authError]);

  return {
    activities,
    loading,
    error,
    isPermissionDenied,
  };
}
