import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getBackendStatus } from '../services/firestoreService';
import { getStorageStatus } from '../services/storageService';
import { subscribeCompanies } from '../services/companyService';
import { subscribeFilings } from '../services/stfFilingService';
import { subscribeDocuments } from '../services/documentService';
import { subscribeNotifications } from '../services/notificationService';
import { subscribeAuditLogs } from '../services/auditService';
import {
  ensureDefaultRulesAndSettings,
  subscribeAppSettings,
  subscribeTaxRules,
} from '../services/settingsService';
import { DEFAULT_APP_SETTINGS, DEFAULT_TAX_RULES } from '../utils/ssclRules';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [companies, setCompanies] = useState([]);
  const [filings, setFilings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [taxRules, setTaxRules] = useState(DEFAULT_TAX_RULES);
  const [appSettings, setAppSettings] = useState(DEFAULT_APP_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [flashes, setFlashes] = useState([]);

  const addFlash = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setFlashes((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setFlashes((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  const dismissFlash = useCallback((id) => {
    setFlashes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    let active = true;
    const unsubs = [];

    async function init() {
      try {
        await ensureDefaultRulesAndSettings();
      } catch (err) {
        if (active) {
          setDataError(err?.message || 'Failed to initialize rules and settings.');
        }
      }

      const handleErr = (err) => {
        if (active) {
          setDataError(err?.message || 'Error synchronizing application records.');
        }
      };

      unsubs.push(subscribeCompanies((items) => active && setCompanies(items), handleErr));
      unsubs.push(
        subscribeFilings((items) => {
          if (active) {
            setFilings(items);
            setLoading(false);
          }
        }, handleErr)
      );
      unsubs.push(subscribeDocuments((items) => active && setDocuments(items), handleErr));
      unsubs.push(subscribeNotifications((items) => active && setNotifications(items), handleErr));
      unsubs.push(subscribeAuditLogs((items) => active && setAuditLogs(items), handleErr));
      unsubs.push(subscribeTaxRules((items) => active && setTaxRules(items), handleErr));
      unsubs.push(subscribeAppSettings((item) => active && setAppSettings(item), handleErr));
    }

    init();

    return () => {
      active = false;
      unsubs.forEach((fn) => typeof fn === 'function' && fn());
    };
  }, []);

  const pendingFilingsCount = useMemo(
    () =>
      filings.filter(
        (f) => f.filingStatus === 'Draft' || f.filingStatus === 'Pending Documents'
      ).length,
    [filings]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const backendStatus = useMemo(() => getBackendStatus(), []);
  const storageStatus = useMemo(() => getStorageStatus(), []);

  const value = {
    companies,
    filings,
    documents,
    notifications,
    auditLogs,
    taxRules,
    appSettings,
    loading,
    dataError,
    pendingFilingsCount,
    unreadNotificationsCount,
    backendStatus,
    storageStatus,
    flashes,
    addFlash,
    dismissFlash,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
