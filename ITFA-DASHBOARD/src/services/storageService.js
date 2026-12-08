import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, storage, isFirebaseConfigured, isStorageConfigured } from '../firebase/firebase';
import { COLLECTIONS } from '../firebase/collections';
import { recordAuditLog } from './firestoreService';
import { validateUploadFile } from '../utils/validators';
import { DEFAULT_SETTINGS } from '../utils/constants';

function requireStorageAndDb() {
  if (!isFirebaseConfigured || !db || !isStorageConfigured || !storage) {
    throw new Error(
      'Firebase Storage/Firestore is not configured. Add VITE_FIREBASE_* credentials including VITE_FIREBASE_STORAGE_BUCKET in .env.'
    );
  }
}

export async function uploadITFADocument({
  file,
  documentType,
  clientId,
  clientName = '',
  tinNumber = '',
  filingId,
  assessmentYear = '',
  staff = null,
  settings = DEFAULT_SETTINGS,
}) {
  requireStorageAndDb();
  const validationErr = validateUploadFile(file, settings);
  if (validationErr) throw new Error(validationErr);

  const safeFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = `itfa_documents/${clientId || 'unlinked'}/${filingId || 'general'}/${safeFileName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  const downloadURL = await getDownloadURL(storageRef);

  const meta = {
    clientId: clientId || '',
    clientName,
    tinNumber,
    filingId: filingId || '',
    assessmentYear,
    documentType,
    fileName: file.name,
    fileSize: file.size,
    contentType: file.type || 'application/octet-stream',
    storagePath,
    downloadURL,
    uploadedByStaffId: staff?.id || '',
    uploadedByStaffName: staff?.fullName || 'Unselected Staff',
    uploadedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, COLLECTIONS.DOCUMENTS), meta);

  await recordAuditLog({
    action: 'DOCUMENT_UPLOADED',
    relatedId: filingId || clientId || docRef.id,
    relatedType: 'itfa_document',
    description: `Uploaded ${documentType} (${file.name}) for ${clientName || clientId} (${assessmentYear})`,
    staff,
  });

  return { id: docRef.id, ...meta, uploadedAt: new Date() };
}

export async function replaceITFADocument({
  existingDoc,
  newFile,
  staff = null,
  settings = DEFAULT_SETTINGS,
}) {
  requireStorageAndDb();
  const validationErr = validateUploadFile(newFile, settings);
  if (validationErr) throw new Error(validationErr);

  // Upload new file
  const safeFileName = `${Date.now()}_${newFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = `itfa_documents/${existingDoc.clientId || 'unlinked'}/${existingDoc.filingId || 'general'}/${safeFileName}`;
  const newRef = ref(storage, storagePath);

  await uploadBytes(newRef, newFile, {
    contentType: newFile.type || 'application/octet-stream',
  });
  const downloadURL = await getDownloadURL(newRef);

  // Delete old storage object if path exists
  if (existingDoc.storagePath) {
    try {
      await deleteObject(ref(storage, existingDoc.storagePath));
    } catch {
      // Ignore if already removed in Storage
    }
  }

  const updates = {
    fileName: newFile.name,
    fileSize: newFile.size,
    contentType: newFile.type || 'application/octet-stream',
    storagePath,
    downloadURL,
    uploadedByStaffId: staff?.id || '',
    uploadedByStaffName: staff?.fullName || 'Unselected Staff',
    uploadedAt: serverTimestamp(),
  };

  await updateDoc(doc(db, COLLECTIONS.DOCUMENTS, existingDoc.id), updates);

  await recordAuditLog({
    action: 'DOCUMENT_REPLACED',
    relatedId: existingDoc.filingId || existingDoc.id,
    relatedType: 'itfa_document',
    description: `Replaced ${existingDoc.documentType} with ${newFile.name} for ${existingDoc.clientName || existingDoc.clientId}`,
    staff,
  });

  return { ...existingDoc, ...updates, uploadedAt: new Date() };
}

export async function removeITFADocument({ existingDoc, staff = null }) {
  requireStorageAndDb();
  if (existingDoc.storagePath) {
    try {
      await deleteObject(ref(storage, existingDoc.storagePath));
    } catch {
      // Ignore missing storage object
    }
  }
  await deleteDoc(doc(db, COLLECTIONS.DOCUMENTS, existingDoc.id));

  await recordAuditLog({
    action: 'DOCUMENT_REMOVED',
    relatedId: existingDoc.filingId || existingDoc.id,
    relatedType: 'itfa_document',
    description: `Removed ${existingDoc.documentType} (${existingDoc.fileName}) for ${existingDoc.clientName || existingDoc.clientId}`,
    staff,
  });
}
