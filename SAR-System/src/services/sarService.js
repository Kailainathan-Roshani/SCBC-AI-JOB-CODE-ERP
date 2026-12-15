import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';

const COLLECTION_NAME = 'sar_requests';
const DEMO_STORAGE_KEY = 'sar_subsystem_reports_v1';
let forceDemoFallback = !isFirebaseConfigured || !db;

function readDemoStore() {
  try {
    localStorage.removeItem('sar_subsystem_demo_reports_v1');
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDemoStore(reports) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(reports));
  } catch (err) {
    console.warn('Local demo storage write failed:', err);
  }
}

function normalizeTimestamp(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val.toDate === 'function') {
    return val.toDate().toISOString();
  }
  if (val.seconds) {
    return new Date(val.seconds * 1000).toISOString();
  }
  return '';
}

function normalizeReportDoc(id, data) {
  return {
    ...data,
    id,
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

const demoListeners = new Set();

function notifyDemoListeners(reports) {
  demoListeners.forEach((cb) => cb(reports));
}

export function subscribeSarReports(onData, onStatusChange) {
  if (!isFirebaseConfigured || !db || forceDemoFallback) {
    forceDemoFallback = true;
    const initial = readDemoStore();
    onData(initial);
    onStatusChange?.({ connected: false, mode: 'demo' });

    const listener = (updated) => onData(updated);
    demoListeners.add(listener);
    return () => {
      demoListeners.delete(listener);
    };
  }

  const q = query(collection(db, COLLECTION_NAME), orderBy('updatedAt', 'desc'));
  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      forceDemoFallback = false;
      const list = snapshot.docs.map((d) => normalizeReportDoc(d.id, d.data()));
      onData(list);
      onStatusChange?.({ connected: true, mode: 'firestore' });
    },
    (err) => {
      console.error('Firestore listener error, switching to Local Demo Mode:', err);
      forceDemoFallback = true;
      const fallback = readDemoStore();
      onData(fallback);
      onStatusChange?.({ connected: false, mode: 'demo', error: err.message });
    }
  );

  return unsubscribe;
}

export async function createSarReport(reportData) {
  const payload = {
    ...reportData,
    status: 'Pending', // New submissions always start as Pending
  };
  delete payload.id;

  if (!isFirebaseConfigured || !db || forceDemoFallback) {
    const now = new Date().toISOString();
    const newDoc = {
      ...payload,
      id: `demo-sar-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [newDoc, ...readDemoStore()];
    writeDemoStore(next);
    notifyDemoListeners(next);
    return newDoc;
  }

  const ref = await addDoc(collection(db, COLLECTION_NAME), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { ...payload, id: ref.id };
}

export async function updateSarReport(id, reportData) {
  const payload = { ...reportData };
  delete payload.id;
  delete payload.createdAt;

  if (!isFirebaseConfigured || !db || forceDemoFallback) {
    const now = new Date().toISOString();
    const current = readDemoStore();
    const next = current.map((item) =>
      item.id === id ? { ...item, ...payload, id, updatedAt: now } : item
    );
    writeDemoStore(next);
    notifyDemoListeners(next);
    return { ...payload, id };
  }

  await updateDoc(doc(db, COLLECTION_NAME, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
  return { ...payload, id };
}

export async function updateSarStatus(id, status) {
  if (!isFirebaseConfigured || !db || forceDemoFallback) {
    const now = new Date().toISOString();
    const current = readDemoStore();
    const next = current.map((item) =>
      item.id === id ? { ...item, status, updatedAt: now } : item
    );
    writeDemoStore(next);
    notifyDemoListeners(next);
    return;
  }

  await updateDoc(doc(db, COLLECTION_NAME, id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSarReport(id) {
  if (!isFirebaseConfigured || !db || forceDemoFallback) {
    const next = readDemoStore().filter((item) => item.id !== id);
    writeDemoStore(next);
    notifyDemoListeners(next);
    return;
  }

  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
