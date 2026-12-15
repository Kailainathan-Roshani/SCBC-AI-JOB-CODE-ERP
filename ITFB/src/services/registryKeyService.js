import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { COLLECTIONS, requireFirestore } from '../firebase.js';
import { buildRegistryKeySlug, normalizeDsRegNo, normalizeNic } from '../utils/validators.js';

export function getDsRegistryKeyId(dsRegistrationNumber) {
  return buildRegistryKeySlug('DS', dsRegistrationNumber);
}

/**
 * Checks whether a DS registration number is already claimed by another ITFB application
 * inside `itfb_registryKeys`.
 */
export async function assertDsRegistryKeyAvailableInTx(
  tx,
  db,
  dsRegistrationNumber,
  currentApplicationId = null
) {
  const keyId = getDsRegistryKeyId(dsRegistrationNumber);
  if (!keyId) return null;

  const keyRef = doc(db, COLLECTIONS.REGISTRY_KEYS, keyId);
  const snap = await tx.get(keyRef);

  if (snap.exists()) {
    const existing = snap.data();
    const ownerAppId = existing.applicationId || existing.appId || null;
    const isReleased = existing.active === false || existing.released === true;

    if (!isReleased && ownerAppId && ownerAppId !== currentApplicationId) {
      const refDisplay = existing.referenceNumber || ownerAppId;
      const err = new Error(
        `DS Registration Number "${normalizeDsRegNo(
          dsRegistrationNumber
        )}" is already registered to application ${refDisplay}.`
      );
      err.code = 'itfb/duplicate-registry-key';
      throw err;
    }
  }

  return keyRef;
}

/**
 * Writes or updates the DS registry key reservation in `itfb_registryKeys` inside a transaction.
 */
export function writeDsRegistryKeyInTx(tx, keyRef, payload, isNewDoc = false) {
  if (!keyRef) return;
  tx.set(
    keyRef,
    {
      keyType: 'dsRegistrationNumber',
      normalizedValue: normalizeDsRegNo(payload.dsRegistrationNumber),
      ownerNic: normalizeNic(payload.ownerNic),
      businessName: String(payload.businessName || '').trim(),
      applicationId: payload.applicationId,
      referenceNumber: payload.referenceNumber,
      status: payload.status,
      active: true,
      released: false,
      updatedAt: serverTimestamp(),
      ...(isNewDoc ? { createdAt: serverTimestamp() } : {}),
    },
    { merge: true }
  );
}

/**
 * Releases any registry key pointing to an application (used on Draft deletion or DS number change).
 */
export async function getRegistryKeysByApplicationId(applicationId) {
  const db = requireFirestore();
  const q = query(
    collection(db, COLLECTIONS.REGISTRY_KEYS),
    where('applicationId', '==', applicationId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() }));
}

export async function lookupRegistryKey(dsRegistrationNumber) {
  const db = requireFirestore();
  const keyId = getDsRegistryKeyId(dsRegistrationNumber);
  if (!keyId) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.REGISTRY_KEYS, keyId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}
