import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { collections, isStorageAvailable, storage } from '../firebase';
import { validateDocumentFile } from '../utils/validation';
import { formatFirebaseError } from './firestoreErrors';

function generateFileId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function uploadItfdDocument({
  applicationId,
  documentType,
  file,
  user,
  onProgress,
}) {
  return new Promise((resolve, reject) => {
    if (!isStorageAvailable || !storage) {
      reject(
        new Error(
          'Firebase Storage is unavailable. Use the Supporting Documents checklist instead.'
        )
      );
      return;
    }

    if (!applicationId) {
      reject(
        new Error(
          'Save the application as a Draft first to obtain an Application ID before uploading documents.'
        )
      );
      return;
    }

    const validation = validateDocumentFile(file);
    if (!validation.valid) {
      reject(new Error(validation.error));
      return;
    }

    const fileId = generateFileId();
    const storagePath = `${collections.storageRoot}/${applicationId}/${documentType}/${fileId}`;
    const storageRef = ref(storage, storagePath);

    const metadata = {
      contentType: file.type || 'application/octet-stream',
      customMetadata: {
        originalName: file.name,
        documentType,
        uploadedBy: user?.uid || 'unknown',
      },
    };

    const uploadTask = uploadBytesResumable(storageRef, file, metadata);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && typeof onProgress === 'function') {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress(pct);
        }
      },
      (error) => {
        reject(new Error(formatFirebaseError(error, 'File upload failed.')));
      },
      () => {
        resolve({
          fileId,
          fileName: file.name,
          fileSize: file.size,
          contentType: file.type || 'application/octet-stream',
          storagePath,
          uploadedAt: new Date().toISOString(),
          uploadedBy: user?.uid || 'unknown',
        });
      }
    );
  });
}

export async function getAuthorizedDocumentDownloadUrl(storagePath) {
  if (!isStorageAvailable || !storage || !storagePath) {
    throw new Error('Firebase Storage is not available for document retrieval.');
  }
  try {
    const fileRef = ref(storage, storagePath);
    return await getDownloadURL(fileRef);
  } catch (err) {
    throw new Error(
      formatFirebaseError(err, 'Unable to fetch authorized document URL.')
    );
  }
}

export async function deleteStorageObjectSafe(storagePath) {
  if (!isStorageAvailable || !storage || !storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Previous object cleanup failure should not undo an already committed metadata update
  }
}
