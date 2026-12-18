import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  ACTIVITY_ACTIONS,
  DFM_STORAGE_ROOT,
  DOCUMENT_CATEGORY_KEYS,
} from '../constants/dfmConstants.js';
import {
  formatDfmError,
  isStorageConfigured,
  requireStorage,
} from '../firebase/firebaseConfig.js';
import { formatActorLabel, sanitizeFileName } from '../utils/formatters.js';
import { validateUploadFile } from '../utils/validation.js';
import { updateRecordDocumentsMetadata } from './dfmService.js';

function assertValidCategory(category) {
  if (!DOCUMENT_CATEGORY_KEYS.includes(category)) {
    const err = new Error('Invalid supporting document category.');
    err.code = 'dfm/validation';
    throw err;
  }
}

export function buildStoragePath(recordId, category, fileName) {
  const safeName = sanitizeFileName(fileName);
  const uniquePrefix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return `${DFM_STORAGE_ROOT}/${recordId}/${category}/${uniquePrefix}_${safeName}`;
}

export function isDocumentStorageReady() {
  return Boolean(isStorageConfigured);
}

/**
 * Uploads one file to private Firebase Storage path `dfm_documents/{recordId}/{category}/`.
 * Never creates fake metadata when Storage is unavailable.
 */
function uploadSingleFile({ recordId, category, file, user, onProgress }) {
  return new Promise((resolve, reject) => {
    let storage;
    try {
      storage = requireStorage();
    } catch (err) {
      reject(err);
      return;
    }

    const validation = validateUploadFile(file);
    if (!validation.valid) {
      const err = new Error(validation.error);
      err.code = 'dfm/validation';
      reject(err);
      return;
    }

    const storagePath = buildStoragePath(recordId, category, file.name);
    const storageRef = ref(storage, storagePath);
    const contentType =
      file.type ||
      (file.name.toLowerCase().endsWith('.pdf')
        ? 'application/pdf'
        : file.name.toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg');

    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType,
      customMetadata: {
        recordId,
        documentCategory: category,
        originalName: sanitizeFileName(file.name),
      },
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => reject(error),
      () => {
        const meta = {
          id: `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
          name: String(file.name || 'document'),
          storagePath,
          category,
          size: Number(file.size || 0),
          contentType,
          uploadedAt: new Date().toISOString(),
          uploadedBy: user.uid,
          uploadedByName: formatActorLabel(user.displayName, user.role),
        };
        resolve(meta);
      }
    );
  });
}

/**
 * Uploads one or more files for a category and persists metadata to Firestore.
 */
export async function uploadDfmDocuments({
  recordId,
  category,
  files,
  currentDocuments,
  user,
  onProgress,
}) {
  assertValidCategory(category);
  if (!user || user.isDevPreview) {
    const err = new Error('Connect Firebase and sign in to upload supporting documents.');
    err.code = 'dfm/storage-unavailable';
    throw err;
  }

  const fileList = Array.from(files || []);
  if (fileList.length === 0) {
    const err = new Error('Select at least one file to upload.');
    err.code = 'dfm/validation';
    throw err;
  }

  const uploadedMetas = [];
  for (let i = 0; i < fileList.length; i += 1) {
    const file = fileList[i];
    const meta = await uploadSingleFile({
      recordId,
      category,
      file,
      user,
      onProgress: (pct) => {
        if (onProgress) {
          const overall = Math.round(((i + pct / 100) / fileList.length) * 100);
          onProgress(overall, file.name);
        }
      },
    });
    uploadedMetas.push(meta);
  }

  const existingList = Array.isArray(currentDocuments?.[category])
    ? currentDocuments[category]
    : [];
  const nextDocuments = {
    ...currentDocuments,
    [category]: [...existingList, ...uploadedMetas],
  };

  try {
    const updated = await updateRecordDocumentsMetadata(recordId, nextDocuments, user, {
      action: ACTIVITY_ACTIONS.DOCUMENT_UPLOADED,
      remarks: `Uploaded ${uploadedMetas.length} file(s) to ${category}.`,
    });
    return updated;
  } catch (firestoreErr) {
    // Best-effort cleanup of newly uploaded orphaned blobs if Firestore metadata write fails
    const storage = (() => {
      try {
        return requireStorage();
      } catch {
        return null;
      }
    })();
    if (storage) {
      await Promise.allSettled(
        uploadedMetas.map((m) => deleteObject(ref(storage, m.storagePath)))
      );
    }
    throw firestoreErr;
  }
}

/**
 * Replaces an existing document safely to prevent data loss:
 * 1. Upload replacement file FIRST.
 * 2. Persist updated metadata in Firestore replacing only the target entry.
 * 3. Delete old Storage object ONLY after Firestore confirms the replacement is linked.
 */
export async function replaceDfmDocument({
  recordId,
  category,
  existingDoc,
  newFile,
  currentDocuments,
  user,
  onProgress,
}) {
  assertValidCategory(category);
  if (!user || user.isDevPreview) {
    const err = new Error('Connect Firebase and sign in to replace supporting documents.');
    err.code = 'dfm/storage-unavailable';
    throw err;
  }

  const replacementMeta = await uploadSingleFile({
    recordId,
    category,
    file: newFile,
    user,
    onProgress,
  });

  const existingList = Array.isArray(currentDocuments?.[category])
    ? currentDocuments[category]
    : [];
  const nextList = existingList.map((item) =>
    item.storagePath === existingDoc.storagePath || (item.id && item.id === existingDoc.id)
      ? replacementMeta
      : item
  );
  const nextDocuments = {
    ...currentDocuments,
    [category]: nextList,
  };

  let updated;
  try {
    updated = await updateRecordDocumentsMetadata(recordId, nextDocuments, user, {
      action: ACTIVITY_ACTIONS.DOCUMENT_REPLACED,
      remarks: `Replaced "${existingDoc.name}" with "${replacementMeta.name}" in ${category}.`,
    });
  } catch (firestoreErr) {
    // Roll back only the NEW replacement upload; preserve existingDoc intact!
    try {
      const storage = requireStorage();
      await deleteObject(ref(storage, replacementMeta.storagePath));
    } catch {
      // ignore cleanup failure
    }
    throw firestoreErr;
  }

  // Only AFTER replacement is uploaded & linked in Firestore, remove old object
  let oldCleanupWarning = null;
  if (existingDoc?.storagePath && existingDoc.storagePath !== replacementMeta.storagePath) {
    try {
      const storage = requireStorage();
      await deleteObject(ref(storage, existingDoc.storagePath));
    } catch {
      oldCleanupWarning = 'Replacement succeeded, but the previous file could not be removed from storage.';
    }
  }

  return { ...updated, warning: oldCleanupWarning };
}

/**
 * Removes an authorized supporting document from an editable record.
 */
export async function removeDfmDocument({
  recordId,
  category,
  targetDoc,
  currentDocuments,
  user,
}) {
  assertValidCategory(category);
  const existingList = Array.isArray(currentDocuments?.[category])
    ? currentDocuments[category]
    : [];
  const nextDocuments = {
    ...currentDocuments,
    [category]: existingList.filter(
      (item) =>
        item.storagePath !== targetDoc.storagePath &&
        (!targetDoc.id || item.id !== targetDoc.id)
    ),
  };

  const updated = await updateRecordDocumentsMetadata(recordId, nextDocuments, user, {
    action: ACTIVITY_ACTIONS.DOCUMENT_REMOVED,
    remarks: `Removed "${targetDoc.name}" from ${category}.`,
  });

  if (targetDoc?.storagePath) {
    try {
      const storage = requireStorage();
      await deleteObject(ref(storage, targetDoc.storagePath));
    } catch {
      // Non-fatal: metadata removal succeeded; storage cleanup can be handled later
    }
  }

  return updated;
}

/**
 * Resolves an authorized, temporary download URL on demand (no public static URLs stored).
 */
export async function getAuthorizedDocumentUrl(docMeta) {
  if (!docMeta?.storagePath) {
    const err = new Error('Document storage path is missing.');
    err.code = 'dfm/storage-unavailable';
    throw err;
  }
  try {
    const storage = requireStorage();
    return await getDownloadURL(ref(storage, docMeta.storagePath));
  } catch (err) {
    const wrapped = new Error(formatDfmError(err));
    wrapped.code = err?.code || 'dfm/storage-unavailable';
    throw wrapped;
  }
}
