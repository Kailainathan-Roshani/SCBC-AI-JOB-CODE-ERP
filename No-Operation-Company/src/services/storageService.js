import { deleteObject, ref } from 'firebase/storage';
import { formatFirebaseError, getFirebaseServices } from '../firebase/firebaseConfig';
import {
  DOCUMENT_CATEGORIES,
  buildCloudinaryDownloadUrl,
  formatFileSize,
  getCloudinaryConfig,
  uploadDocumentToCloudinary,
  validateUploadFile,
} from './cloudinaryService';

export {
  DOCUMENT_CATEGORIES,
  buildCloudinaryDownloadUrl,
  formatFileSize,
  getCloudinaryConfig,
  validateUploadFile,
};

export function uploadDocumentFile({
  submissionId,
  referenceNumber,
  file,
  category = 'Supporting_Documents',
  userId,
  onProgress,
}) {
  return uploadDocumentToCloudinary({
    applicationId: submissionId,
    referenceNumber,
    file,
    category,
    userId,
    onProgress,
  });
}

export async function deleteDocumentFile(docItem) {
  // Unsigned Cloudinary clients do not expose API secrets for server-side destroy calls;
  // metadata is removed from Cloud Firestore. Legacy Firebase Storage items are still cleaned up.
  if (docItem?.storageProvider !== 'firebase' && docItem?.storageMode !== 'firebase') {
    return;
  }

  if (!docItem?.storagePath) {
    return;
  }

  const { configured, storage } = getFirebaseServices();
  if (!configured || !storage) {
    return;
  }

  try {
    const fileRef = ref(storage, docItem.storagePath);
    await deleteObject(fileRef);
  } catch (err) {
    if (err?.code !== 'storage/object-not-found') {
      throw new Error(
        formatFirebaseError(
          err,
          `Failed to delete "${docItem.documentName || docItem.originalFileName || docItem.name}"`
        )
      );
    }
  }
}
