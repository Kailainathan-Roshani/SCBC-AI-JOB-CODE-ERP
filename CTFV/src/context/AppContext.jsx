import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { isFirebaseConfigured, initError } from '../firebase/config';
import { COLLECTIONS, subscribeCollection, upsertSetting } from '../firebase/firestoreService';
import { DEFAULT_VAT_CONFIG } from '../utils/vatEngine';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [activeModule, setActiveModule] = useState('dashboard');
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);
  const [vatRegistrations, setVatRegistrations] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [vatCalculations, setVatCalculations] = useState([]);
  const [vatReturns, setVatReturns] = useState([]);
  const [vatPayments, setVatPayments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [vatConfig, setVatConfig] = useState(DEFAULT_VAT_CONFIG);

  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [firebaseError, setFirebaseError] = useState(
    initError ? initError.message : ''
  );
  const [flashes, setFlashes] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const dismissFlash = useCallback((id) => {
    setFlashes((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setFlashes((prev) => [...prev.slice(-4), { id, message, type }]);
      setTimeout(() => {
        dismissFlash(id);
      }, 4800);
    },
    [dismissFlash]
  );

  const confirmAction = useCallback(({ title, message, confirmLabel = 'Delete', onConfirm }) => {
    setConfirmState({ title, message, confirmLabel, onConfirm });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }

    let pendingInit = 10;
    const markLoaded = () => {
      pendingInit -= 1;
      if (pendingInit <= 0) setLoading(false);
    };

    const handleErr = (msg) => {
      setFirebaseError(msg);
      markLoaded();
    };

    const unsubs = [
      subscribeCollection(
        COLLECTIONS.COMPANIES,
        (items) => {
          setCompanies(items);
          setFirebaseError('');
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.CLIENTS,
        (items) => {
          setClients(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.VAT_REGISTRATIONS,
        (items) => {
          setVatRegistrations(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.SALES,
        (items) => {
          setSales(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.PURCHASES,
        (items) => {
          setPurchases(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.VAT_CALCULATIONS,
        (items) => {
          setVatCalculations(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.VAT_RETURNS,
        (items) => {
          setVatReturns(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.VAT_PAYMENTS,
        (items) => {
          setVatPayments(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.DOCUMENTS,
        (items) => {
          setDocuments(items);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.VAT_SETTINGS,
        (items) => {
          const globalDoc = items.find((d) => d.id === 'sriLankaVatConfig');
          if (globalDoc) {
            setVatConfig({
              ...DEFAULT_VAT_CONFIG,
              ...globalDoc,
              rates:
                Array.isArray(globalDoc.rates) && globalDoc.rates.length > 0
                  ? globalDoc.rates
                  : DEFAULT_VAT_CONFIG.rates,
            });
          }
          markLoaded();
        },
        handleErr
      ),
    ];

    return () => {
      unsubs.forEach((u) => u && u());
    };
  }, []);

  const saveVatConfig = useCallback(
    async (nextConfig) => {
      setVatConfig(nextConfig);
      if (isFirebaseConfigured) {
        await upsertSetting('sriLankaVatConfig', nextConfig);
      }
      notify('VAT rate configuration saved.', 'success');
    },
    [notify]
  );

  const activeVatRates = useMemo(() => {
    const list = Array.isArray(vatConfig?.rates) ? vatConfig.rates : DEFAULT_VAT_CONFIG.rates;
    return list.filter((r) => r.active !== false);
  }, [vatConfig]);

  const defaultVatRate = useMemo(() => {
    const def = activeVatRates.find((r) => r.isDefault) || activeVatRates[0];
    return def ? Number(def.rate) : 18;
  }, [activeVatRates]);

  const value = useMemo(
    () => ({
      activeModule,
      setActiveModule,
      companies,
      clients,
      vatRegistrations,
      sales,
      purchases,
      vatCalculations,
      vatReturns,
      vatPayments,
      documents,
      vatConfig,
      activeVatRates,
      defaultVatRate,
      saveVatConfig,
      loading,
      isFirebaseConfigured,
      firebaseError,
      flashes,
      notify,
      dismissFlash,
      confirmState,
      confirmAction,
      closeConfirm,
      previewDoc,
      setPreviewDoc,
    }),
    [
      activeModule,
      companies,
      clients,
      vatRegistrations,
      sales,
      purchases,
      vatCalculations,
      vatReturns,
      vatPayments,
      documents,
      vatConfig,
      activeVatRates,
      defaultVatRate,
      saveVatConfig,
      loading,
      firebaseError,
      flashes,
      notify,
      dismissFlash,
      confirmState,
      confirmAction,
      closeConfirm,
      previewDoc,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
