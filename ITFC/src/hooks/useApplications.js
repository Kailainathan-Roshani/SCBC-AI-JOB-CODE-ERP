import { useCallback, useEffect, useMemo, useState } from 'react';
import { APPLICATION_STATUSES } from '../constants/statuses';
import { firebaseStatus } from '../firebase';
import {
  fetchAllApplications,
  subscribeApplications,
} from '../services/applicationService';
import { toDate } from '../utils/formatters';

export function computeApplicationStats(applications = []) {
  const stats = {
    total: applications.length,
    draft: 0,
    pendingVerification: 0,
    correctionRequired: 0,
    readyForRamis: 0,
    submittedToRamis: 0,
    completed: 0,
  };

  for (const app of applications) {
    switch (app.status) {
      case APPLICATION_STATUSES.DRAFT:
        stats.draft += 1;
        break;
      case APPLICATION_STATUSES.PENDING_VERIFICATION:
        stats.pendingVerification += 1;
        break;
      case APPLICATION_STATUSES.CORRECTION_REQUIRED:
        stats.correctionRequired += 1;
        break;
      case APPLICATION_STATUSES.READY_FOR_RAMIS:
        stats.readyForRamis += 1;
        break;
      case APPLICATION_STATUSES.SUBMITTED_TO_RAMIS:
        stats.submittedToRamis += 1;
        break;
      case APPLICATION_STATUSES.COMPLETED:
        stats.completed += 1;
        break;
      default:
        break;
    }
  }

  return stats;
}

export function filterApplications(
  applications = [],
  { search = '', category = 'ALL', status = 'ALL', dateFrom = '', dateTo = '' } = {}
) {
  const q = String(search || '').trim().toLowerCase();
  const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
  const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

  return applications.filter((app) => {
    if (category && category !== 'ALL' && app.taxpayerCategory !== category) {
      return false;
    }
    if (status && status !== 'ALL' && app.status !== status) {
      return false;
    }
    if (fromTime || toTime) {
      const appDate = toDate(app.createdAt || app.updatedAt);
      const time = appDate ? appDate.getTime() : null;
      if (time === null) return false;
      if (fromTime && time < fromTime) return false;
      if (toTime && time > toTime) return false;
    }
    if (q) {
      const haystack = [
        app.referenceNumber,
        app.fullName,
        app.nic,
        app.phone,
        app.email,
        app.taxpayerCategory,
        app.status,
        app.assessmentYear,
        app.ramisTracking?.ramisReferenceNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function useApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(firebaseStatus.isConfigured);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!firebaseStatus.isConfigured) {
      setLoading(false);
      setApplications([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchAllApplications();
      setApplications(data);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!firebaseStatus.isConfigured) {
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeApplications(
      (data) => {
        setApplications(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const stats = useMemo(
    () => computeApplicationStats(applications),
    [applications]
  );

  return {
    applications,
    stats,
    loading,
    error,
    reload,
  };
}
