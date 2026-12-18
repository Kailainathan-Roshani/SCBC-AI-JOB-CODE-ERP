import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, isStorageFlagEnabled, firebaseConfig } from '../firebase/firebase';
import { idbDelete, idbGet, idbGetAll, idbPut } from './localStore';

const localListeners = new Map();

function notifyLocalListeners(collectionName) {
  const set = localListeners.get(collectionName);
  if (!set) return;
  idbGetAll(collectionName).then((items) => {
    set.forEach((cb) => cb(items));
  });
}

export function getBackendStatus() {
  return {
    firestoreConnected: isFirebaseConfigured && Boolean(db),
    projectId: firebaseConfig.projectId || null,
    storageConfigured: isFirebaseConfigured && isStorageFlagEnabled,
    modeLabel: isFirebaseConfigured
      ? 'Firebase Firestore Connected'
      : 'Local IndexedDB Persistence (Add .env for Firebase Firestore)',
  };
}

export function generateId(prefix = 'rec') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeDoc(id, data) {
  const copy = { ...data, id };
  if (copy.createdAt?.toDate) copy.createdAt = copy.createdAt.toDate().toISOString();
  if (copy.updatedAt?.toDate) copy.updatedAt = copy.updatedAt.toDate().toISOString();
  if (copy.uploadedAt?.toDate) copy.uploadedAt = copy.uploadedAt.toDate().toISOString();
  return copy;
}

export async function listRecords(collectionName) {
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, collectionName));
    return snap.docs.map((d) => normalizeDoc(d.id, d.data()));
  }
  return idbGetAll(collectionName);
}

export async function getRecord(collectionName, id) {
  if (!id) return null;
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, collectionName, id));
    return snap.exists() ? normalizeDoc(snap.id, snap.data()) : null;
  }
  return idbGet(collectionName, id);
}

export async function saveRecord(collectionName, id, payload, { isNew = false } = {}) {
  const nowIso = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const ref = doc(db, collectionName, id);
    const dataToWrite = {
      ...payload,
      id,
      updatedAt: serverTimestamp(),
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
    };
    await setDoc(ref, dataToWrite, { merge: true });
    const fresh = await getDoc(ref);
    return fresh.exists() ? normalizeDoc(fresh.id, fresh.data()) : { ...payload, id, updatedAt: nowIso };
  }

  const existing = await idbGet(collectionName, id);
  const record = {
    ...(existing || {}),
    ...payload,
    id,
    createdAt: existing?.createdAt || payload.createdAt || nowIso,
    updatedAt: nowIso,
  };
  await idbPut(collectionName, record);
  notifyLocalListeners(collectionName);
  return record;
}

export async function updateRecord(collectionName, id, partial) {
  const nowIso = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const ref = doc(db, collectionName, id);
    await updateDoc(ref, { ...partial, updatedAt: serverTimestamp() });
    const fresh = await getDoc(ref);
    return fresh.exists() ? normalizeDoc(fresh.id, fresh.data()) : { id, ...partial };
  }
  const existing = await idbGet(collectionName, id);
  if (!existing) throw new Error(`Record ${id} not found in ${collectionName}.`);
  const updated = { ...existing, ...partial, updatedAt: nowIso };
  await idbPut(collectionName, updated);
  notifyLocalListeners(collectionName);
  return updated;
}

export async function removeRecord(collectionName, id) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, collectionName, id));
    return true;
  }
  await idbDelete(collectionName, id);
  notifyLocalListeners(collectionName);
  return true;
}

export function subscribeCollection(collectionName, callback, onError) {
  if (isFirebaseConfigured && db) {
    return onSnapshot(
      collection(db, collectionName),
      (snap) => {
        callback(snap.docs.map((d) => normalizeDoc(d.id, d.data())));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  if (!localListeners.has(collectionName)) {
    localListeners.set(collectionName, new Set());
  }
  const set = localListeners.get(collectionName);
  set.add(callback);
  idbGetAll(collectionName)
    .then((items) => callback(items))
    .catch((err) => onError && onError(err));

  return () => {
    set.delete(callback);
  };
}

/**
 * Atomic filing write with duplicate TIN + Assessment Year + Quarter lock enforcement.
 */
export async function saveFilingAtomic({
  filingId,
  filingData,
  duplicateKey,
  previousDuplicateKey,
  isNew,
}) {
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    const filingRef = doc(db, 'stfFilings', filingId);
    const lockRef = doc(db, 'filingPeriodLocks', duplicateKey);

    await runTransaction(db, async (tx) => {
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists()) {
        const ownerId = lockSnap.data()?.filingId;
        if (ownerId && ownerId !== filingId) {
          throw new Error(
            `Duplicate filing prevented: A filing already exists for TIN ${filingData.tinNumber}, ${filingData.assessmentYear}, ${filingData.quarter}.`
          );
        }
      }

      if (previousDuplicateKey && previousDuplicateKey !== duplicateKey) {
        const prevLockRef = doc(db, 'filingPeriodLocks', previousDuplicateKey);
        const prevSnap = await tx.get(prevLockRef);
        if (prevSnap.exists() && prevSnap.data()?.filingId === filingId) {
          tx.delete(prevLockRef);
        }
      }

      tx.set(lockRef, {
        id: duplicateKey,
        filingId,
        tinNumber: filingData.tinNumber,
        assessmentYear: filingData.assessmentYear,
        quarter: filingData.quarter,
        updatedAt: serverTimestamp(),
      });

      tx.set(
        filingRef,
        {
          ...filingData,
          id: filingId,
          duplicateKey,
          updatedAt: serverTimestamp(),
          ...(isNew ? { createdAt: serverTimestamp() } : {}),
        },
        { merge: true }
      );
    });

    const fresh = await getDoc(filingRef);
    return fresh.exists() ? normalizeDoc(fresh.id, fresh.data()) : { ...filingData, id: filingId };
  }

  // Local IndexedDB atomic check
  const allFilings = await idbGetAll('stfFilings');
  const conflict = allFilings.find((f) => f.duplicateKey === duplicateKey && f.id !== filingId);
  if (conflict) {
    throw new Error(
      `Duplicate filing prevented: A filing already exists for TIN ${filingData.tinNumber}, ${filingData.assessmentYear}, ${filingData.quarter}.`
    );
  }

  if (previousDuplicateKey && previousDuplicateKey !== duplicateKey) {
    await idbDelete('filingPeriodLocks', previousDuplicateKey);
  }
  await idbPut('filingPeriodLocks', {
    id: duplicateKey,
    filingId,
    tinNumber: filingData.tinNumber,
    assessmentYear: filingData.assessmentYear,
    quarter: filingData.quarter,
  });

  const existing = await idbGet('stfFilings', filingId);
  const record = {
    ...(existing || {}),
    ...filingData,
    id: filingId,
    duplicateKey,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };
  await idbPut('stfFilings', record);
  notifyLocalListeners('stfFilings');
  return record;
}

export async function deleteFilingAtomic(filingId, duplicateKey) {
  if (isFirebaseConfigured && db) {
    const filingRef = doc(db, 'stfFilings', filingId);
    await runTransaction(db, async (tx) => {
      if (duplicateKey) {
        const lockRef = doc(db, 'filingPeriodLocks', duplicateKey);
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists() && lockSnap.data()?.filingId === filingId) {
          tx.delete(lockRef);
        }
      }
      tx.delete(filingRef);
    });
    return true;
  }

  if (duplicateKey) {
    const lock = await idbGet('filingPeriodLocks', duplicateKey);
    if (lock?.filingId === filingId) {
      await idbDelete('filingPeriodLocks', duplicateKey);
    }
  }
  await idbDelete('stfFilings', filingId);
  notifyLocalListeners('stfFilings');
  return true;
}
