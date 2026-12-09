import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/firebase.js';
import { F03_COLLECTIONS, HISTORY_ACTIONS } from '../utils/f03Constants.js';
import { sanitizeText } from '../utils/f03Validation.js';
import { recordHistory } from './f03HistoryService.js';

function actorMeta(actor) {
  return {
    uid: actor?.uid || '',
    name: actor?.name || 'Staff',
    role: actor?.role || 'staff',
  };
}

export async function listApplicationDocuments(applicationId) {
  const q = applicationId
    ? query(collection(db, F03_COLLECTIONS.DOCUMENTS), where('applicationId', '==', applicationId))
    : collection(db, F03_COLLECTIONS.DOCUMENTS);
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
  return rows;
}

export async function uploadF03Document({
  applicationId,
  file,
  category,
  directorName = '',
  actor,
}) {
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageCategory = category.replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageRef = ref(storage, `f03/${applicationId}/${storageCategory}/${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);

  const meta = {
    applicationId,
    category,
    directorName: sanitizeText(directorName),
    name: file.name,
    size: file.size,
    type: file.type,
    url,
    path: storageRef.fullPath,
    status: 'Uploaded',
    uploadedBy: actor?.uid || '',
    uploadedByName: actor?.name || 'Staff',
    uploadedByMeta: actorMeta(actor),
    uploadedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, F03_COLLECTIONS.DOCUMENTS), meta);

  await recordHistory({
    applicationId,
    actionType: HISTORY_ACTIONS.DOC_UPLOADED,
    newValue: `${category}: ${file.name}`,
    description: `Uploaded ${category} document "${file.name}".`,
    actor,
  });

  return { id: docRef.id, ...meta };
}

export async function replaceF03Document({
  existingDoc,
  applicationId,
  file,
  actor,
}) {
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageCategory = (existingDoc.category || 'Other').replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageRef = ref(storage, `f03/${applicationId}/${storageCategory}/${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);

  if (existingDoc.path) {
    await deleteObject(ref(storage, existingDoc.path)).catch((err) => {
      if (err?.code !== 'storage/object-not-found') {
        console.warn('[F03] Previous file cleanup warning:', err?.message || err);
      }
    });
  }

  const updated = {
    name: file.name,
    size: file.size,
    type: file.type,
    url,
    path: storageRef.fullPath,
    status: 'Replaced',
    uploadedBy: actor?.uid || '',
    uploadedByName: actor?.name || 'Staff',
    uploadedByMeta: actorMeta(actor),
    uploadedAt: serverTimestamp(),
  };

  await updateDoc(doc(db, F03_COLLECTIONS.DOCUMENTS, existingDoc.id), updated);

  await recordHistory({
    applicationId,
    actionType: HISTORY_ACTIONS.DOC_REPLACED,
    previousValue: existingDoc.name,
    newValue: file.name,
    description: `Replaced ${existingDoc.category} document "${existingDoc.name}" with "${file.name}".`,
    actor,
  });

  return { ...existingDoc, ...updated };
}

export async function removeF03Document({ docItem, applicationId, actor }) {
  if (docItem.path) {
    await deleteObject(ref(storage, docItem.path)).catch((err) => {
      if (err?.code !== 'storage/object-not-found') throw err;
    });
  }
  await deleteDoc(doc(db, F03_COLLECTIONS.DOCUMENTS, docItem.id));

  await recordHistory({
    applicationId,
    actionType: HISTORY_ACTIONS.DOC_REMOVED,
    previousValue: `${docItem.category}: ${docItem.name}`,
    description: `Removed ${docItem.category} document "${docItem.name}".`,
    actor,
  });
}
