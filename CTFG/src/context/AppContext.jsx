import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { COLLECTIONS } from '../services/firebase/collections';
import { subscribeCollection, subscribeDocument } from '../services/firebase/firestoreHelpers';
import { isFirebaseConfigured, ensureFirebaseAuth } from '../firebase';

const AppContext = createContext(null);

const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'CTFG Guarantee Limited',
  registrationNo: '',
  email: '',
  phone: '',
  address: '',
  website: '',
  logoUrl: '',
  logoStoragePath: '',
};

const DEFAULT_SYSTEM_SETTINGS = {
  currency: 'USD',
  dateFormat: 'DD MMM YYYY',
  defaultGuaranteePeriodMonths: 12,
  autoGenerateCodes: true,
  expiryReminderDays: 30,
};

const DEFAULT_GUARANTEE_TYPES = [
  'Performance Guarantee',
  'Bid / Tender Bond',
  'Advance Payment Guarantee',
  'Retention Money Guarantee',
  'Customs & Financial Guarantee',
  'Credit & Trade Guarantee',
];

const DEFAULT_NOTIFICATION_SETTINGS = {
  onNewApplication: true,
  onApproval: true,
  onRejection: true,
  onPayment: true,
  onExpiryReminder: true,
  onDocumentRequest: true,
};

export function AppProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [authState, setAuthState] = useState({
    configured: isFirebaseConfigured,
    authenticated: false,
    uid: null,
    authError: null,
  });
  const [firestoreError, setFirestoreError] = useState(null);

  const [companySettings, setCompanySettings] = useState(DEFAULT_COMPANY_SETTINGS);
  const [systemSettings, setSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [guaranteeTypes, setGuaranteeTypes] = useState(DEFAULT_GUARANTEE_TYPES);
  const [notificationSettings, setNotificationSettings] = useState(DEFAULT_NOTIFICATION_SETTINGS);
  const [permissionsConfig, setPermissionsConfig] = useState({});

  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeOperatorId, setActiveOperatorId] = useState(() => {
    try {
      return localStorage.getItem('ctfg_active_operator_id') || '';
    } catch {
      return '';
    }
  });

  const addToast = useCallback((message, type = 'success', title = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    ensureFirebaseAuth().then((res) => {
      setAuthState({
        configured: true,
        authenticated: res.authenticated,
        uid: res.uid,
        authError: res.error,
      });
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !authState.authenticated) return undefined;

    const handleSubError = (err) => {
      setFirestoreError(err?.message || 'Firestore permission or connection error.');
    };

    const unsubs = [
      subscribeDocument(
        COLLECTIONS.SETTINGS,
        'company',
        (doc) => {
          setFirestoreError(null);
          if (doc) setCompanySettings({ ...DEFAULT_COMPANY_SETTINGS, ...doc });
        },
        handleSubError
      ),
      subscribeDocument(
        COLLECTIONS.SETTINGS,
        'system',
        (doc) => {
          if (doc) setSystemSettings({ ...DEFAULT_SYSTEM_SETTINGS, ...doc });
        },
        handleSubError
      ),
      subscribeDocument(
        COLLECTIONS.SETTINGS,
        'guaranteeTypes',
        (doc) => {
          if (doc?.items && Array.isArray(doc.items) && doc.items.length > 0) {
            setGuaranteeTypes(doc.items);
          }
        },
        handleSubError
      ),
      subscribeDocument(
        COLLECTIONS.SETTINGS,
        'notifications',
        (doc) => {
          if (doc) setNotificationSettings({ ...DEFAULT_NOTIFICATION_SETTINGS, ...doc });
        },
        handleSubError
      ),
      subscribeDocument(
        COLLECTIONS.SETTINGS,
        'permissions',
        (doc) => {
          if (doc) setPermissionsConfig(doc);
        },
        handleSubError
      ),
      subscribeCollection(
        COLLECTIONS.NOTIFICATIONS,
        { orderField: 'createdAt', orderDirection: 'desc' },
        (rows) => setNotifications(rows),
        handleSubError
      ),
      subscribeCollection(
        COLLECTIONS.USERS,
        { orderField: 'createdAt', orderDirection: 'desc' },
        (rows) => setUsers(rows),
        handleSubError
      ),
    ];

    return () => unsubs.forEach((u) => u && u());
  }, [authState.authenticated]);

  const selectOperator = useCallback((userId) => {
    setActiveOperatorId(userId);
    try {
      localStorage.setItem('ctfg_active_operator_id', userId);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const activeOperator = useMemo(() => {
    const activeUsers = users.filter((u) => u.status === 'Active');
    const matched = activeUsers.find((u) => u.id === activeOperatorId);
    if (matched) return matched;
    if (activeUsers.length > 0) return activeUsers[0];
    return {
      id: 'system-operator',
      fullName: 'Operations Console',
      role: 'Admin',
      email: '',
    };
  }, [users, activeOperatorId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      toasts,
      addToast,
      dismissToast,
      authState,
      firestoreError,
      companySettings,
      systemSettings,
      guaranteeTypes,
      notificationSettings,
      permissionsConfig,
      notifications,
      unreadCount,
      users,
      activeOperator,
      selectOperator,
    }),
    [
      toasts,
      addToast,
      dismissToast,
      authState,
      firestoreError,
      companySettings,
      systemSettings,
      guaranteeTypes,
      notificationSettings,
      permissionsConfig,
      notifications,
      unreadCount,
      users,
      activeOperator,
      selectOperator,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

