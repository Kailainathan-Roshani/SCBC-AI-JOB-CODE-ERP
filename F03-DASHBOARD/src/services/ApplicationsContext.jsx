import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeApplications, subscribeRecentHistory } from './applicationsService';
import { subscribeStaff } from './staffService';
import { subscribeNotifications, subscribeSettings } from './settingsService';
import { applySettings, normalizeSettings } from '../utils/constants';

const Ctx = createContext(null);
const STORAGE_KEY = 'f03.workingAs';

const readSaved = () => { try { return localStorage.getItem(STORAGE_KEY) || ''; } catch { return ''; } };

/**
 * Live data shared by every page: applications, history, staff, notifications and settings.
 * "Working As" (the selected staff member) is kept in localStorage so it survives navigation and refresh.
 * It records who did something – it does NOT verify who is actually at the keyboard.
 */
export function ApplicationsProvider({ children }) {
  const [all, setAll] = useState([]);
  const [history, setHistory] = useState([]);
  const [staff, setStaff] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [settingsRaw, setSettingsRaw] = useState({});
  const [loading, setLoading] = useState({ apps: true, staff: true });
  const [error, setError] = useState(null);
  const [workingAsId, setWorkingAsId] = useState(readSaved);

  // settings are applied during render so validators / lists see them immediately
  const settings = useMemo(() => normalizeSettings(settingsRaw), [settingsRaw]);
  applySettings(settingsRaw);

  useEffect(() => {
    const fail = (err) => { setError((prev) => prev || err); setLoading({ apps: false, staff: false }); };
    const offs = [
      subscribeApplications((rows) => { setAll(rows); setLoading((l) => ({ ...l, apps: false })); setError(null); }, fail),
      subscribeRecentHistory(setHistory, fail),
      subscribeStaff((rows) => { setStaff(rows); setLoading((l) => ({ ...l, staff: false })); }, fail),
      subscribeNotifications(setNotifications, fail),
      subscribeSettings(setSettingsRaw, fail),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  const setWorkingAs = useCallback((id) => {
    setWorkingAsId(id);
    try { if (id) localStorage.setItem(STORAGE_KEY, id); else localStorage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  }, []);

  const value = useMemo(() => {
    const selected = staff.find((s) => s.id === workingAsId) || null;
    const current = selected && selected.status === 'Active' ? selected : null; // inactive / missing => must reselect
    return {
      all, // includes soft-deleted
      applications: all.filter((a) => !a.deleted),
      history, staff, notifications, settings,
      unread: notifications.filter((n) => !n.read).length,
      current, selectedInactive: Boolean(selected && !current),
      workingAsId, setWorkingAs,
      loading: loading.apps || loading.staff, error,
    };
  }, [all, history, staff, notifications, settings, workingAsId, setWorkingAs, loading, error]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApplications = () => useContext(Ctx);
