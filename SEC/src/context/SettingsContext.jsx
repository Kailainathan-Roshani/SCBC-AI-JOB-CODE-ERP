import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { isFirebaseConfigured } from '../firebase/firebase';
import { COLLECTIONS, subscribeToCollection, setRecord, logActivity } from '../firebase/firestore';

export const DEFAULT_SETTINGS = {
  organizationName: 'SEC Corporate Coordination',
  registrationCode: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  systemName: 'SEC – Resolutions, Meeting & Coordination System',
  dateFormat: 'DD MMM YYYY',
  currency: 'USD',
  defaultPageSize: 10,
  timezone: 'Asia/Colombo',
  upcomingMeetingReminderDays: 7,
  enableDeadlineAlerts: true,
  enableOverdueAlerts: true,
  maxUploadMb: 15,
  defaultDocumentCategory: 'Supporting Document',
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  loading: false,
  saveSettings: async () => {},
  flash: null,
  showFlash: () => {},
  clearFlash: () => {},
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = subscribeToCollection(
      COLLECTIONS.SYSTEM_SETTINGS,
      (rows) => {
        const general = rows.find((r) => r.id === 'general') || rows[0];
        if (general) {
          setSettings((prev) => ({ ...prev, ...general }));
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
      { orderField: '' }
    );

    return () => unsubscribe();
  }, []);

  const showFlash = useCallback((type, message) => {
    const id = Date.now();
    setFlash({ id, type, message });
    setTimeout(() => {
      setFlash((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  }, []);

  const clearFlash = useCallback(() => setFlash(null), []);

  const saveSettings = useCallback(async (nextValues) => {
    const payload = { ...DEFAULT_SETTINGS, ...nextValues };
    await setRecord(COLLECTIONS.SYSTEM_SETTINGS, 'general', payload, 'save-settings');
    await logActivity({
      eventType: 'System Settings Updated',
      entityType: 'settings',
      entityId: 'general',
      entityLabel: payload.systemName,
    });
    setSettings(payload);
    return payload;
  }, []);

  return (
    <SettingsContext.Provider
      value={{ settings, loading, saveSettings, flash, showFlash, clearFlash }}
    >
      {children}
      {flash && (
        <div className="flash-wrap no-print" role="status" aria-live="polite">
          <div className={`flash ${flash.type || 'info'}`}>
            <span>{flash.message}</span>
            <button type="button" onClick={clearFlash} aria-label="Dismiss message">
              ×
            </button>
          </div>
        </div>
      )}
    </SettingsContext.Provider>
  );
}

export function useSystemSettings() {
  return useContext(SettingsContext);
}
