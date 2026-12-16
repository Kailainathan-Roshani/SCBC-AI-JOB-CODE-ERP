import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db, firebaseStatus } from '../firebase';
import { COLLECTIONS } from '../constants/collections';
import { normalizeNic } from '../utils/formatters';
import {
  createNotConfiguredError,
  mapFirestoreError,
} from './firestoreErrorUtils';

export function buildRegistryKeyId(nic, assessmentYear) {
  const cleanNic = normalizeNic(nic);
  const cleanYear = String(assessmentYear || '')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '-');
  if (!cleanNic) return '';
  return cleanYear ? `${cleanNic}_${cleanYear}` : cleanNic;
}

export async function getRegistryKey(keyId) {
  if (!firebaseStatus.isConfigured || !db) {
    throw createNotConfiguredError();
  }
  if (!keyId) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.REGISTRY_KEYS, keyId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to check ITFC registry key.');
  }
}

export async function listRegistryKeys() {
  if (!firebaseStatus.isConfigured || !db) {
    throw createNotConfiguredError();
  }
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.REGISTRY_KEYS));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    throw mapFirestoreError(error, 'Failed to load ITFC registry keys.');
  }
}
