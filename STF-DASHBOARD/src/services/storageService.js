import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { isFirebaseConfigured, isStorageFlagEnabled, storage } from '../firebase/firebase';
import { idbDeleteFileBlob, idbGetFileBlob, idbSaveFileBlob } from './localStore';

export function getStorageStatus() {
  if (isFirebaseConfigured && isStorageFlagEnabled && storage) {
    return {
      mode: 'firebase-storage',
      available: true,
      label: 'Firebase Storage Active (Spark Plan Verified via Config)',
      description: 'Documents upload directly to the configured Firebase Storage bucket.',
    };
  }
  if (isFirebaseConfigured && !isStorageFlagEnabled) {
    return {
      mode: 'local-indexeddb',
      available: false,
      label: 'Firebase Storage Disabled (Spark Plan Safe Mode)',
      description:
        'VITE_FIREBASE_ENABLE_STORAGE is false. Documents are stored in Local IndexedDB for free-plan development without faking Firebase Storage uploads.',
    };
  }
  return {
    mode: 'local-indexeddb',
    available: false,
    label: 'Local Development Storage (IndexedDB Fallback)',
    description:
      'Firebase .env is not configured yet. Files are persisted locally in browser IndexedDB for preview and download.',
  };
}

/**
 * Upload a file cleanly.
 * Never fakes a Firebase Storage upload: if Firebase Storage is enabled and fails,
 * reports the exact failure so the caller knows Firebase Storage did not confirm the upload.
 */
export async function uploadDocumentBinary({ file, documentId, storagePath, onProgress }) {
  if (isFirebaseConfigured && isStorageFlagEnabled && storage) {
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            : 0;
          if (onProgress) onProgress(pct);
        },
        (error) => {
          const msg =
            error?.code === 'storage/unauthorized'
              ? 'Firebase Storage rejected the upload (unauthorized / Spark plan rules or bucket not provisioned). File was NOT uploaded.'
              : `Firebase Storage upload failed (${error?.code || 'unknown'}): ${error?.message || 'Unable to confirm upload.'}`;
          reject(new Error(msg));
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
            resolve({
              storageProvider: 'firebase-storage',
              storagePath,
              downloadUrl,
              isLocalFallback: false,
            });
          } catch (err) {
            reject(new Error(`Upload finished but could not retrieve confirmed download URL: ${err.message}`));
          }
        }
      );
    });
  }

  // Free-plan / local development alternative: explicit IndexedDB binary persistence
  if (onProgress) onProgress(25);
  await idbSaveFileBlob(documentId, file, { fileName: file.name, mimeType: file.type });
  if (onProgress) onProgress(100);

  return {
    storageProvider: 'local-indexeddb',
    storagePath: `indexeddb://localFiles/${documentId}`,
    downloadUrl: '',
    isLocalFallback: true,
  };
}

export async function resolveDocumentPreviewUrl(docRecord) {
  if (!docRecord) return null;
  if (docRecord.storageProvider === 'firebase-storage' && docRecord.downloadUrl) {
    return { url: docRecord.downloadUrl, revokeAfter: false };
  }
  if (docRecord.storageProvider === 'local-indexeddb') {
    const blob = await idbGetFileBlob(docRecord.id);
    if (!blob) return null;
    const objectUrl = URL.createObjectURL(blob);
    return { url: objectUrl, revokeAfter: true };
  }
  return null;
}

export async function deleteDocumentBinary(docRecord) {
  if (!docRecord) return;
  if (docRecord.storageProvider === 'firebase-storage' && storage && docRecord.storagePath) {
    try {
      await deleteObject(ref(storage, docRecord.storagePath));
    } catch (err) {
      if (err?.code !== 'storage/object-not-found') {
        throw err;
      }
    }
    return;
  }
  if (docRecord.storageProvider === 'local-indexeddb') {
    await idbDeleteFileBlob(docRecord.id);
  }
}
