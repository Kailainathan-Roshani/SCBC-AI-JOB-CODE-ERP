import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

export async function logAction(action, entity, entityId, before = null, after = null) {
  if (!isFirebaseConfigured()) return null;
  try {
    const ref = await addDoc(collection(db, 'audit'), {
      action,
      entity,
      entityId,
      before,
      after,
      ts: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    console.error('Failed to write audit log:', err);
    return null;
  }
}
