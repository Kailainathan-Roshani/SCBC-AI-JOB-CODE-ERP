import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { DFM_COLLECTIONS, ROLES } from '../constants/dfmConstants.js';
import { db, isFirebaseConfigured } from '../firebase/firebaseConfig.js';
import { formatActorLabel } from '../utils/formatters.js';

/**
 * Builds an immutable append-only dfm_activity entry payload.
 * Never includes emails, tokens, or credentials.
 */
export function buildActivityPayload({
  recordId,
  referenceNumber,
  action,
  previousStatus = null,
  newStatus = null,
  actor,
  remarks = '',
  timestamp,
}) {
  const safeRole = actor?.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.STAFF;
  return {
    recordId: String(recordId || ''),
    referenceNumber: String(referenceNumber || ''),
    action: String(action || ''),
    previousStatus: previousStatus ?? null,
    newStatus: newStatus ?? null,
    actorUid: String(actor?.uid || ''),
    actorName: formatActorLabel(actor?.displayName, safeRole),
    actorRole: safeRole,
    remarks: String(remarks || '').trim(),
    timestamp,
  };
}

/**
 * Builds an immutable record-specific history entry payload.
 */
export function buildHistoryPayload({
  previousStatus = null,
  newStatus = null,
  action,
  actor,
  remarks = '',
  timestamp,
}) {
  const safeRole = actor?.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.STAFF;
  return {
    from: previousStatus ?? null,
    to: newStatus ?? null,
    action: String(action || ''),
    remarks: String(remarks || '').trim(),
    by: String(actor?.uid || ''),
    byName: formatActorLabel(actor?.displayName, safeRole),
    byRole: safeRole,
    at: timestamp,
  };
}

/**
 * Subscribes to top-level dfm_activity feed respecting role permissions.
 * Admin reads all DFM activity; Staff reads only their own activity entries (or scoped to record).
 */
export function subscribeDfmActivity(user, maxEntries, onData, onError) {
  if (!isFirebaseConfigured || !db || !user || user.isDevPreview) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, DFM_COLLECTIONS.ACTIVITY);
  const q =
    user.role === ROLES.ADMIN
      ? query(colRef, orderBy('timestamp', 'desc'), limit(maxEntries))
      : query(
          colRef,
          where('actorUid', '==', user.uid),
          orderBy('timestamp', 'desc'),
          limit(maxEntries)
        );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Subscribes to immutable activity entries scoped to a single DFM record.
 */
export function subscribeRecordHistory(recordId, onData, onError) {
  if (!isFirebaseConfigured || !db || !recordId) {
    onData([]);
    return () => {};
  }

  const colRef = collection(
    db,
    DFM_COLLECTIONS.RECORDS,
    recordId,
    DFM_COLLECTIONS.HISTORY_SUBCOLLECTION
  );
  const q = query(colRef, orderBy('at', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}
