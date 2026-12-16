import {
  addDoc,
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, firebaseStatus } from '../firebase';
import { COLLECTIONS } from '../constants/collections';
import { toDate } from '../utils/formatters';
import {
  createNotConfiguredError,
  getActorSnapshot,
  mapFirestoreError,
} from './firestoreErrorUtils';

function sortActivityDesc(items) {
  return [...items].sort((a, b) => {
    const da = toDate(a.createdAt || a.clientTimestamp)?.getTime() || 0;
    const dbTime = toDate(b.createdAt || b.clientTimestamp)?.getTime() || 0;
    return dbTime - da;
  });
}

/**
 * Creates an immutable activity log entry in `itfc_activity`.
 * Activity documents are append-only and are never updated or deleted.
 */
export async function recordActivity({
  applicationId,
  referenceNumber,
  clientName,
  nic,
  taxpayerCategory,
  action,
  fromStatus = null,
  toStatus = null,
  summary,
  remarks = '',
  actor = null,
}) {
  if (!firebaseStatus.isConfigured || !db) {
    throw createNotConfiguredError();
  }

  try {
    const payload = {
      applicationId: applicationId || null,
      referenceNumber: referenceNumber || '',
      clientName: clientName || '',
      nic: nic || '',
      taxpayerCategory: taxpayerCategory || '',
      action,
      fromStatus,
      toStatus,
      summary: summary || action,
      remarks: remarks || '',
      performedBy: getActorSnapshot(actor),
      createdAt: serverTimestamp(),
      clientTimestamp: new Date().toISOString(),
    };

    const ref = await addDoc(collection(db, COLLECTIONS.ACTIVITY), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to record activity entry.');
  }
}

export function subscribeRecentActivity(maxItems = 100, onData, onError) {
  if (!firebaseStatus.isConfigured || !db) {
    onError?.(createNotConfiguredError());
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.ACTIVITY),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      onData(sortActivityDesc(items));
    },
    (error) => {
      onError?.(mapFirestoreError(error, 'Unable to load activity feed.'));
    }
  );
}

export async function fetchApplicationActivity(applicationId) {
  if (!firebaseStatus.isConfigured || !db) {
    throw createNotConfiguredError();
  }

  try {
    const q = query(
      collection(db, COLLECTIONS.ACTIVITY),
      where('applicationId', '==', applicationId)
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    return sortActivityDesc(items);
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to load application activity history.');
  }
}
