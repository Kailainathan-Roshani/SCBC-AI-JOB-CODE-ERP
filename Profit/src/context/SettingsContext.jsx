import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS } from '../constants/options';
import { isFirebaseConfigured } from '../firebase/config';
import { getCompanySettings, saveCompanySettings } from '../services/firestoreService';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifications, setNotifications] = useState(() =>
    isFirebaseConfigured
      ? [
          {
            id: 'init-ready',
            title: 'Cloud Firestore Connected',
            detail: 'Live database persistence and Firebase Storage uploads are active.',
            time: 'Session Start',
          },
        ]
      : [
          {
            id: 'init-env',
            title: 'Firebase Setup Required',
            detail: 'Add VITE_FIREBASE_* keys to .env to connect Cloud Firestore and Storage.',
            time: 'Action Needed',
          },
        ]
  );

  const pushNotification = useCallback((title, detail) => {
    setNotifications((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        detail,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const refreshSettings = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setSettingsLoaded(true);
      return;
    }
    try {
      const loaded = await getCompanySettings(DEFAULT_SETTINGS);
      setSettings(loaded);
    } catch {
      // Keep defaults if collection/document cannot be read yet
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettings = useCallback(
    async (nextSettings) => {
      const saved = await saveCompanySettings(nextSettings);
      setSettings(saved);
      pushNotification('Settings Updated', 'Corporate preferences saved to Cloud Firestore.');
      return saved;
    },
    [pushNotification]
  );

  return (
    <SettingsContext.Provider
      value={{
        settings,
        settingsLoaded,
        updateSettings,
        refreshSettings,
        globalSearch,
        setGlobalSearch,
        notifications,
        pushNotification,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
