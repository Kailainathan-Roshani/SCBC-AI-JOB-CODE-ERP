import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { storage, isFirebaseConfigured, ensureSessionAuth } from './config';
import { COLLECTIONS, createRecord, deleteRecord } from './firestoreService';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_PREFIXES = [
  'application/pdf',
  'image/',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export function validateUploadFile(file) {
  if (!file) return 'Please select a file to upload.';
  if (file.size <= 0) return 'Selected file is empty.';
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File exceeds the 15 MB maximum limit.';
  }
  const type = (file.type || '').toLowerCase();
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const allowedExts = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'csv', 'xlsx', 'xls'];
  const mimeOk = ALLOWED_MIME_PREFIXES.some((prefix) => type.startsWith(prefix));
  if (!mimeOk && !allowedExts.includes(ext)) {
    return 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, CSV, XLSX.';
  }
  return null;
}

function sanitizeFileName(name) {
  return String(name || 'document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
}

/**
 * Uploads a file to Firebase Storage with stall detection so uploads never hang indefinitely.
 * Saves metadata + Storage reference into Firestore `documents` collection upon completion.
 */
export async function uploadDocumentFile({
  file,
  category = 'supporting-document',
  companyId = 'general',
  companyName = '',
  relatedType = '',
  relatedId = '',
  title = '',
  onProgress,
}) {
  if (!isFirebaseConfigured || !storage) {
    throw new Error('Firebase Storage is not configured. Set VITE_FIREBASE_* variables in .env.');
  }

  const validationError = validateUploadFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  await ensureSessionAuth();

  const safeCategory = sanitizeFileName(category);
  const safeCompany = sanitizeFileName(companyId || 'general');
  const uniqueName = `${Date.now()}_${sanitizeFileName(file.name)}`;
  const storagePath = `ctfv/${safeCategory}/${safeCompany}/${uniqueName}`;
  const storageRef = ref(storage, storagePath);

  const uploadResult = await new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    let lastBytes = -1;
    let settled = false;

    // Watchdog: cancel upload if stalled for 20s without progress
    const watchdog = setInterval(() => {
      if (settled) return;
      const snap = uploadTask.snapshot;
      if (snap && snap.bytesTransferred === lastBytes) {
        settled = true;
        clearInterval(watchdog);
        try {
          uploadTask.cancel();
        } catch {
          // ignore cancel errors
        }
        reject(
          new Error(
            'Upload timed out due to stalled connection or Firebase Storage rules/CORS configuration.'
          )
        );
      } else if (snap) {
        lastBytes = snap.bytesTransferred;
      }
    }, 20000);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const total = snapshot.totalBytes || file.size || 1;
        const pct = Math.min(100, Math.round((snapshot.bytesTransferred / total) * 100));
        onProgress?.(pct);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearInterval(watchdog);
        if (err?.code === 'storage/unauthorized') {
          reject(new Error('Storage upload denied by Firebase Storage Security Rules.'));
        } else if (err?.code === 'storage/canceled') {
          reject(new Error('File upload was cancelled.'));
        } else {
          reject(new Error(err?.message || 'File upload failed.'));
        }
      },
      async () => {
        if (settled) return;
        settled = true;
        clearInterval(watchdog);
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          onProgress?.(100);
          resolve({
            downloadUrl,
            storagePath,
            size: file.size,
            contentType: file.type || 'application/octet-stream',
          });
        } catch (err) {
          reject(new Error(err?.message || 'Failed to retrieve file download URL.'));
        }
      }
    );
  });

  const docMetadata = {
    title: title || file.name,
    fileName: file.name,
    category: safeCategory,
    companyId: companyId || '',
    companyName: companyName || '',
    relatedType,
    relatedId,
    storagePath: uploadResult.storagePath,
    downloadUrl: uploadResult.downloadUrl,
    contentType: uploadResult.contentType,
    fileSize: uploadResult.size,
    uploadedDate: new Date().toISOString().slice(0, 10),
  };

  const docId = await createRecord(COLLECTIONS.DOCUMENTS, docMetadata);

  return {
    id: docId,
    ...docMetadata,
  };
}

export async function deleteStoredDocument(docRecord) {
  if (!docRecord?.id) throw new Error('Document record ID is missing.');
  if (docRecord.storagePath && storage && isFirebaseConfigured) {
    try {
      await ensureSessionAuth();
      const fileRef = ref(storage, docRecord.storagePath);
      await deleteObject(fileRef);
    } catch (err) {
      if (err?.code !== 'storage/object-not-found') {
        throw new Error(err?.message || 'Failed to delete file from Firebase Storage.');
      }
    }
  }
  await deleteRecord(COLLECTIONS.DOCUMENTS, docRecord.id);
  return true;
}
