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
import {
  COLLECTIONS,
  db,
  isFirebaseConfigured,
  isPermissionDeniedError,
  requireFirestore,
} from '../firebase.js';
import { normalizeActivity, sortByMostRecent } from '../utils/normalize.js';

/**
 * Records an immutable activity entry in `itfb_activity` and an immutable
 * per-application audit entry in `itfb_applications/{id}/history`.
 */
export async function recordApplicationAudit({
  applicationId,
  referenceNumber,
  action,
  summary,
  fromStatus = null,
  toStatus = null,
  remarks = '',
  actor = null,
  metadata = null,
  skipHistorySubcollection = false,
}) {
  const firestore = requireFirestore();

  const payload = {
    applicationId,
    referenceNumber: referenceNumber || applicationId,
    action,
    summary,
    fromStatus,
    toStatus,
    remarks: remarks || '',
    actor: actor || null,
    metadata: metadata || null,
    module: 'ITFB',
    immutable: true,
    createdAt: serverTimestamp(),
  };

  // Primary activity record in `itfb_activity`
  const activityRef = await addDoc(collection(firestore, COLLECTIONS.ACTIVITY), payload);

  let historySubcollectionId = null;
  let historySubcollectionWarning = null;

  if (!skipHistorySubcollection && applicationId) {
    try {
      const histRef = await addDoc(
        collection(firestore, COLLECTIONS.APPLICATIONS, applicationId, 'history'),
        {
          ...payload,
          activityId: activityRef.id,
        }
      );
      historySubcollectionId = histRef.id;
    } catch (err) {
      // If existing Firestore rules only expose the 4 top-level collections and not the subcollection,
      // preserve transparency without silently claiming the subcollection write succeeded.
      if (isPermissionDeniedError(err)) {
        historySubcollectionWarning =
          'Immutable history subcollection write was denied by Firestore rules; audit record was persisted in itfb_activity.';
      } else {
        historySubcollectionWarning = err.message;
      }
    }
  }

  return {
    activityId: activityRef.id,
    historySubcollectionId,
    historySubcollectionWarning,
  };
}

/**
 * Subscribes to `itfb_activity` without requiring composite indexes so existing documents
 * with varying fields are always returned reliably.
 */
export function subscribeActivityFeed(onData, onError, maxItems = 100) {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const activityQuery = query(
    collection(db, COLLECTIONS.ACTIVITY),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );

  let fallbackUnsub = null;

  const unsubscribe = onSnapshot(
    activityQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => normalizeActivity(d.id, d.data()));
      onData(sortByMostRecent(items, 'createdAt'));
    },
    (error) => {
      // If existing docs lack `createdAt` or index fails, fall back cleanly on non-permission errors
      if (!isPermissionDeniedError(error) && !fallbackUnsub) {
        fallbackUnsub = onSnapshot(
          collection(db, COLLECTIONS.ACTIVITY),
          (snap) => {
            const items = snap.docs.map((d) => normalizeActivity(d.id, d.data()));
            onData(sortByMostRecent(items, 'createdAt').slice(0, maxItems));
          },
          onError
        );
        return;
      }
      onError?.(error);
    }
  );

  return () => {
    unsubscribe();
    if (fallbackUnsub) fallbackUnsub();
  };
}

/**
 * Loads combined history from `itfb_applications/{id}/history` and `itfb_activity`
 * for an application, deduplicating mirrored entries by `activityId` / id.
 */
export async function fetchApplicationHistory(applicationId) {
  const firestore = requireFirestore();
  const warnings = [];
  const subHistoryItems = [];
  const activityItems = [];

  try {
    const histSnap = await getDocs(
      collection(firestore, COLLECTIONS.APPLICATIONS, applicationId, 'history')
    );
    histSnap.forEach((docSnap) => {
      const data = docSnap.data();
      subHistoryItems.push({
        ...normalizeActivity(docSnap.id, {
          ...data,
          source: 'itfb_applications/history',
        }),
        mirroredActivityId: data.activityId || null,
      });
    });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      warnings.push(
        'Reading application history subcollection was denied by Firestore rules; displaying activity log records from itfb_activity.'
      );
    } else {
      warnings.push(err.message);
    }
  }

  const actQuery = query(
    collection(firestore, COLLECTIONS.ACTIVITY),
    where('applicationId', '==', applicationId)
  );
  const actSnap = await getDocs(actQuery);
  const seenActivityIds = new Set(
    subHistoryItems.map((item) => item.mirroredActivityId).filter(Boolean)
  );

  actSnap.forEach((docSnap) => {
    if (!seenActivityIds.has(docSnap.id)) {
      activityItems.push(
        normalizeActivity(docSnap.id, {
          ...docSnap.data(),
          source: 'itfb_activity',
        })
      );
    }
  });

  const combined = sortByMostRecent([...subHistoryItems, ...activityItems], 'createdAt');
  return { entries: combined, warnings };
}
