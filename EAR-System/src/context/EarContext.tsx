import React, { createContext, useCallback, useEffect, useReducer } from 'react';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import {
  DEFAULT_MASTER_DATA,
  EarAuditLogEntry,
  EarDocumentMetadata,
  EarFormValues,
  EarReport,
  EarStatus,
  MasterDataMap,
  MasterDataType,
} from '../types/ear';
import { buildEarReportPayload, generateEarReference } from '../utils/earHelpers';

const LOCAL_REPORTS_KEY = 'ear_local_reports';

// If a report with this EAR reference already exists, we update it instead of creating a duplicate.
async function findReportIdByEarRef(earRef: string): Promise<string | undefined> {
  if (!earRef) return undefined;
  if (!isFirebaseConfigured) {
    return readLocalReports().find((r) => r.earRef === earRef)?.id;
  }
  const snap = await getDocs(query(collection(db, 'ear_reports'), where('earRef', '==', earRef)));
  return snap.empty ? undefined : snap.docs[0].id;
}

export interface FlashMessage {
  id: number;
  type: 'notice' | 'err';
  message: string;
}

interface EarState {
  reports: EarReport[];
  masterData: MasterDataMap;
  loading: boolean;
  saving: boolean;
  error: string | null;
  flash: FlashMessage | null;
}

type EarAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_SAVING'; payload: boolean }
  | { type: 'SET_REPORTS'; payload: EarReport[] }
  | { type: 'SET_MASTER_DATA'; payload: MasterDataMap }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_FLASH'; payload: FlashMessage | null };

const initialState: EarState = {
  reports: [],
  masterData: DEFAULT_MASTER_DATA,
  loading: true,
  saving: false,
  error: null,
  flash: null,
};

function earReducer(state: EarState, action: EarAction): EarState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_SAVING':
      return { ...state, saving: action.payload };
    case 'SET_REPORTS':
      return { ...state, reports: action.payload, loading: false, error: null };
    case 'SET_MASTER_DATA':
      return { ...state, masterData: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_FLASH':
      return { ...state, flash: action.payload };
    default:
      return state;
  }
}

export interface EarContextValue extends EarState {
  showFlash: (type: 'notice' | 'err', message: string) => void;
  clearFlash: () => void;
  saveDraft: (values: EarFormValues, existingId?: string) => Promise<string>;
  submitReport: (values: EarFormValues, existingId?: string) => Promise<string>;
  updateReportStatus: (
    reportId: string,
    nextStatus: EarStatus,
    note?: string
  ) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  saveDocumentMetadata: (
    reportId: string,
    metadata: Omit<EarDocumentMetadata, 'id' | 'uploadedAt'>
  ) => Promise<void>;
}

export const EarContext = createContext<EarContextValue | undefined>(undefined);

function sortReportsByRecent(items: EarReport[]): EarReport[] {
  const toMillis = (val: unknown): number => {
    if (!val) return 0;
    if (typeof val === 'object' && val !== null && 'toMillis' in val) {
      return (val as { toMillis: () => number }).toMillis();
    }
    if (typeof val === 'string' || val instanceof Date) {
      const t = new Date(val).getTime();
      return Number.isNaN(t) ? 0 : t;
    }
    return 0;
  };
  return [...items].sort((a, b) => {
    const bt = toMillis(b.updatedAt) || toMillis(b.createdAt);
    const at = toMillis(a.updatedAt) || toMillis(a.createdAt);
    return bt - at;
  });
}

function readLocalReports(): EarReport[] {
  try {
    const raw = localStorage.getItem(LOCAL_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sortReportsByRecent(parsed) : [];
  } catch {
    return [];
  }
}

function writeLocalReports(items: EarReport[]): EarReport[] {
  const sorted = sortReportsByRecent(items);
  try {
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota issues
  }
  return sorted;
}

export const EarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(earReducer, initialState);

  const showFlash = useCallback((type: 'notice' | 'err', message: string) => {
    dispatch({
      type: 'SET_FLASH',
      payload: { id: Date.now(), type, message },
    });
  }, []);

  const clearFlash = useCallback(() => {
    dispatch({ type: 'SET_FLASH', payload: null });
  }, []);

  useEffect(() => {
    if (!state.flash) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'SET_FLASH', payload: null });
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [state.flash]);

  // Real-time listener for EAR reports (or localStorage fallback)
  useEffect(() => {
    if (!isFirebaseConfigured) {
      dispatch({ type: 'SET_REPORTS', payload: readLocalReports() });
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });

    const reportsQuery = query(
      collection(db, 'ear_reports'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const list: EarReport[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<EarReport, 'id'>),
        }));
        dispatch({ type: 'SET_REPORTS', payload: sortReportsByRecent(list) });
      },
      (err) => {
        dispatch({ type: 'SET_ERROR', payload: err.message });
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time listener for master_data
  useEffect(() => {
    if (!isFirebaseConfigured) {
      dispatch({ type: 'SET_MASTER_DATA', payload: DEFAULT_MASTER_DATA });
      return;
    }

    const masterRef = collection(db, 'master_data');
    const unsubscribe = onSnapshot(
      masterRef,
      (snapshot) => {
        const merged: MasterDataMap = { ...DEFAULT_MASTER_DATA };
        snapshot.docs.forEach((docSnap) => {
          const key = docSnap.id as MasterDataType;
          const items = docSnap.data().items;
          if (key in merged && Array.isArray(items) && items.length > 0) {
            merged[key] = items.map(String);
          }
        });
        dispatch({ type: 'SET_MASTER_DATA', payload: merged });
      },
      () => {
        dispatch({ type: 'SET_MASTER_DATA', payload: DEFAULT_MASTER_DATA });
      }
    );

    return () => unsubscribe();
  }, []);

  const saveDraft = useCallback(
    async (values: EarFormValues, existingId?: string): Promise<string> => {
      dispatch({ type: 'SET_SAVING', payload: true });
      try {
        const earRef = values.earRef.trim() || (await generateEarReference());
        const targetId = existingId || (await findReportIdByEarRef(earRef));
        const normalizedValues: EarFormValues = { ...values, earRef };
        const nextStatus: EarStatus =
          targetId && values.status !== 'Draft' ? values.status : 'Draft';
        const payload = buildEarReportPayload(normalizedValues, nextStatus);

        const actorName = values.auditorName.trim() || values.createdBy || 'Engagement Auditor';
        const logEntry: EarAuditLogEntry = {
          action: targetId ? 'Saved Draft' : 'Created Draft',
          by: actorName,
          byUid: 'system',
          role: 'auditor',
          at: new Date().toISOString(),
        };

        if (!isFirebaseConfigured) {
          const nowIso = new Date().toISOString();
          const current = readLocalReports();
          if (targetId) {
            const updated = current.map((item) =>
              item.id === targetId
                ? {
                    ...item,
                    ...payload,
                    updatedAt: nowIso,
                    auditLog: [...(item.auditLog || []), logEntry],
                  }
                : item
            );
            dispatch({ type: 'SET_REPORTS', payload: writeLocalReports(updated) });
            showFlash('notice', `Draft saved (${earRef}).`);
            return targetId;
          }

          const newId = `local-${Date.now()}`;
          const newDoc: EarReport = {
            id: newId,
            ...payload,
            createdAt: nowIso,
            updatedAt: nowIso,
            auditLog: [logEntry],
          };
          dispatch({ type: 'SET_REPORTS', payload: writeLocalReports([newDoc, ...current]) });
          showFlash('notice', `Draft created (${earRef}).`);
          return newId;
        }

        if (targetId) {
          const docRef = doc(db, 'ear_reports', targetId);
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
            auditLog: arrayUnion(logEntry),
          });
          showFlash('notice', `Draft saved (${earRef}).`);
          return targetId;
        }

        const created = await addDoc(collection(db, 'ear_reports'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          auditLog: [logEntry],
        });
        showFlash('notice', `Draft created (${earRef}).`);
        return created.id;
      } finally {
        dispatch({ type: 'SET_SAVING', payload: false });
      }
    },
    [showFlash]
  );

  const submitReport = useCallback(
    async (values: EarFormValues, existingId?: string): Promise<string> => {
      dispatch({ type: 'SET_SAVING', payload: true });
      try {
        const earRef = values.earRef.trim() || (await generateEarReference());
        const targetId = existingId || (await findReportIdByEarRef(earRef));
        const normalizedValues: EarFormValues = { ...values, earRef };
        const payload = buildEarReportPayload(normalizedValues, 'Submitted');

        const actorName = values.auditorName.trim() || values.createdBy || 'Engagement Auditor';
        const logEntry: EarAuditLogEntry = {
          action: 'Submitted for Review',
          by: actorName,
          byUid: 'system',
          role: 'auditor',
          at: new Date().toISOString(),
        };

        if (!isFirebaseConfigured) {
          const nowIso = new Date().toISOString();
          const current = readLocalReports();
          if (targetId) {
            const updated = current.map((item) =>
              item.id === targetId
                ? {
                    ...item,
                    ...payload,
                    status: 'Submitted' as EarStatus,
                    updatedAt: nowIso,
                    auditLog: [...(item.auditLog || []), logEntry],
                  }
                : item
            );
            dispatch({ type: 'SET_REPORTS', payload: writeLocalReports(updated) });
            showFlash('notice', `EAR ${earRef} submitted successfully.`);
            return targetId;
          }

          const newId = `local-${Date.now()}`;
          const newDoc: EarReport = {
            id: newId,
            ...payload,
            status: 'Submitted',
            createdAt: nowIso,
            updatedAt: nowIso,
            auditLog: [logEntry],
          };
          dispatch({ type: 'SET_REPORTS', payload: writeLocalReports([newDoc, ...current]) });
          showFlash('notice', `EAR ${earRef} submitted successfully.`);
          return newId;
        }

        if (targetId) {
          const docRef = doc(db, 'ear_reports', targetId);
          await updateDoc(docRef, {
            ...payload,
            status: 'Submitted',
            updatedAt: serverTimestamp(),
            auditLog: arrayUnion(logEntry),
          });
          showFlash('notice', `EAR ${earRef} submitted successfully.`);
          return targetId;
        }

        const created = await addDoc(collection(db, 'ear_reports'), {
          ...payload,
          status: 'Submitted',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          auditLog: [logEntry],
        });
        showFlash('notice', `EAR ${earRef} submitted successfully.`);
        return created.id;
      } finally {
        dispatch({ type: 'SET_SAVING', payload: false });
      }
    },
    [showFlash]
  );

  const updateReportStatus = useCallback(
    async (reportId: string, nextStatus: EarStatus, note?: string): Promise<void> => {
      dispatch({ type: 'SET_SAVING', payload: true });
      try {
        const logEntry: EarAuditLogEntry = {
          action: `Status changed to ${nextStatus}`,
          by: 'Senior Auditor',
          byUid: 'system',
          role: 'senior_auditor',
          at: new Date().toISOString(),
          ...(note ? { note } : {}),
        };

        if (!isFirebaseConfigured) {
          const nowIso = new Date().toISOString();
          const current = readLocalReports();
          const updated = current.map((item) =>
            item.id === reportId
              ? {
                  ...item,
                  status: nextStatus,
                  updatedAt: nowIso,
                  auditLog: [...(item.auditLog || []), logEntry],
                }
              : item
          );
          dispatch({ type: 'SET_REPORTS', payload: writeLocalReports(updated) });
          showFlash('notice', `Report status updated to ${nextStatus}.`);
          return;
        }

        const docRef = doc(db, 'ear_reports', reportId);
        await updateDoc(docRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
          auditLog: arrayUnion(logEntry),
        });
        showFlash('notice', `Report status updated to ${nextStatus}.`);
      } finally {
        dispatch({ type: 'SET_SAVING', payload: false });
      }
    },
    [showFlash]
  );

  const deleteReport = useCallback(
    async (reportId: string): Promise<void> => {
      dispatch({ type: 'SET_SAVING', payload: true });
      try {
        if (!isFirebaseConfigured) {
          const current = readLocalReports();
          const filtered = current.filter((item) => item.id !== reportId);
          dispatch({ type: 'SET_REPORTS', payload: writeLocalReports(filtered) });
          showFlash('notice', 'EAR report deleted.');
          return;
        }

        await deleteDoc(doc(db, 'ear_reports', reportId));
        showFlash('notice', 'EAR report deleted.');
      } finally {
        dispatch({ type: 'SET_SAVING', payload: false });
      }
    },
    [showFlash]
  );

  const saveDocumentMetadata = useCallback(
    async (
      reportId: string,
      metadata: Omit<EarDocumentMetadata, 'id' | 'uploadedAt'>
    ): Promise<void> => {
      if (!isFirebaseConfigured) return;
      const subCol = collection(db, 'ear_reports', reportId, 'documents');
      await addDoc(subCol, {
        ...metadata,
        uploadedAt: serverTimestamp(),
      });
    },
    []
  );

  return (
    <EarContext.Provider
      value={{
        ...state,
        showFlash,
        clearFlash,
        saveDraft,
        submitReport,
        updateReportStatus,
        deleteReport,
        saveDocumentMetadata,
      }}
    >
      {children}
    </EarContext.Provider>
  );
};