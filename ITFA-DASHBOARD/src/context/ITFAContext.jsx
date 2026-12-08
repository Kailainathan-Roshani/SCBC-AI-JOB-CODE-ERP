import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  isFirebaseConfigured,
  isStorageConfigured,
  firebaseInitError,
  missingFirebaseEnvVars,
} from '../firebase/firebase';
import {
  getAppSettings,
  listAllTaxRules,
  listClients,
  listFilings,
  listNotifications,
  listStaff,
} from '../services/firestoreService';
import { DEFAULT_SETTINGS } from '../utils/constants';

const ITFAContext = createContext(null);
const WORKING_AS_KEY = 'itfa_working_as_staff_id';

export function ITFAProvider({ children }) {
  const [loadingGlobal, setLoadingGlobal] = useState(true);
  const [firebaseError, setFirebaseError] = useState(firebaseInitError || '');
  const [staffList, setStaffList] = useState([]);
  const [clients, setClients] = useState([]);
  const [filings, setFilings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [taxRulesByYear, setTaxRulesByYear] = useState({});
  const [selectedAssessmentYear, setSelectedAssessmentYear] = useState(
    DEFAULT_SETTINGS.defaultAssessmentYear
  );
  const [workingAsStaffId, setWorkingAsStaffIdState] = useState(() => {
    try {
      return localStorage.getItem(WORKING_AS_KEY) || '';
    } catch {
      return '';
    }
  });
  const [flashes, setFlashes] = useState([]);

  const showFlash = useCallback((message, type = 'info', duration = 4500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFlashes((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => {
        setFlashes((prev) => prev.filter((f) => f.id !== id));
      }, duration);
    }
  }, []);

  const dismissFlash = useCallback((id) => {
    setFlashes((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const setWorkingAsStaffId = useCallback((staffId) => {
    setWorkingAsStaffIdState(staffId);
    try {
      if (staffId) localStorage.setItem(WORKING_AS_KEY, staffId);
      else localStorage.removeItem(WORKING_AS_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingGlobal(true);
    setFirebaseError(firebaseInitError || '');
    try {
      const loadedSettings = await getAppSettings();
      setSettings(loadedSettings);
      const years = loadedSettings.assessmentYears || DEFAULT_SETTINGS.assessmentYears;

      const [staffRows, clientRows, filingRows, notifRows, rulesMap] = await Promise.all([
        listStaff(),
        listClients(),
        listFilings(),
        listNotifications(),
        listAllTaxRules(years),
      ]);

      setStaffList(staffRows);
      setClients(clientRows);
      setFilings(filingRows);
      setNotifications(notifRows);
      setTaxRulesByYear(rulesMap);

      // Ensure selected assessment year remains valid
      setSelectedAssessmentYear((prev) => {
        if (prev === 'ALL' || years.includes(prev)) return prev;
        return loadedSettings.defaultAssessmentYear || years[years.length - 1] || '2025/2026';
      });

      // Validate workingAsStaffId against loaded active staff
      setWorkingAsStaffIdState((prevId) => {
        if (!prevId) return '';
        const found = staffRows.find((s) => s.id === prevId && s.status !== 'Inactive');
        return found ? prevId : '';
      });
    } catch (err) {
      setFirebaseError(err?.message || 'Unable to load ITFA data from Firestore.');
    } finally {
      setLoadingGlobal(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const activeStaffList = useMemo(
    () => staffList.filter((s) => s.status !== 'Inactive'),
    [staffList]
  );

  const workingAsStaff = useMemo(
    () => activeStaffList.find((s) => s.id === workingAsStaffId) || null,
    [activeStaffList, workingAsStaffId]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const pendingFilingsCount = useMemo(
    () =>
      filings.filter(
        (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
      ).length,
    [filings]
  );

  const value = {
    isFirebaseConfigured,
    isStorageConfigured,
    missingFirebaseEnvVars,
    firebaseError,
    loadingGlobal,
    staffList,
    activeStaffList,
    workingAsStaffId,
    workingAsStaff,
    setWorkingAsStaffId,
    clients,
    filings,
    notifications,
    unreadNotificationsCount,
    pendingFilingsCount,
    settings,
    taxRulesByYear,
    selectedAssessmentYear,
    setSelectedAssessmentYear,
    refreshAll,
    flashes,
    showFlash,
    dismissFlash,
  };

  return <ITFAContext.Provider value={value}>{children}</ITFAContext.Provider>;
}

export function useITFA() {
  const ctx = useContext(ITFAContext);
  if (!ctx) throw new Error('useITFA must be used within an ITFAProvider');
  return ctx;
}
