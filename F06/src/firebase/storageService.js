import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { isStorageConfigured, storage } from './config';

export function uploadDocumentFile(applicationId, file, onProgress) {
  if (!isStorageConfigured || !storage) {
    return Promise.reject(new Error('Firebase Storage is not configured. Add the storage bucket in .env.'));
  }
  const safeName = file.name.replace(/[^\w.\-]+/g, '_');
  const storagePath = `form06/${applicationId}/documents/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });
    task.on(
      'state_changed',
      (snapshot) => {
        if (!onProgress || !snapshot.totalBytes) return;
        onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
      },
      (error) => reject(error),
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({
            storagePath,
            downloadUrl,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || 'application/octet-stream',
          });
        } catch (error) {
          reject(error);
        }
      }
    );
  });
}

export async function deleteDocumentFile(storagePath) {
  if (!storagePath || !isStorageConfigured || !storage) return;
  await deleteObject(ref(storage, storagePath));
}

export async function downloadDocumentFile(downloadUrl, fileName) {
  const response = await fetch(downloadUrl);
  if (!response.ok) throw new Error('The file could not be downloaded.');
  const blob = await response.blob();
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = fileName || 'document';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
