import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseConfigured, storage } from '../firebase/config';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);
const MIME_BY_EXTENSION = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

export function validateAttachmentFile(file) {
  if (!file) return null;
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Attachment exceeds 10 MB maximum size.';
  }
  const extension = file.name?.split('.').pop()?.toLowerCase();
  if (!extension || !MIME_BY_EXTENSION[extension]) {
    return 'Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG file.';
  }
  if (file.type && (!ALLOWED_TYPES.has(file.type) || file.type !== MIME_BY_EXTENSION[extension])) {
    return 'Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG file.';
  }
  return null;
}

export async function uploadDocument(folder, file) {
  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      'Firebase Storage is not configured. Configure .env credentials before uploading attachments.'
    );
  }
  const validationError = validateAttachmentFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  const contentType = MIME_BY_EXTENSION[file.name.split('.').pop().toLowerCase()];

  await uploadBytes(storageRef, file, {
    contentType,
  });
  const url = await getDownloadURL(storageRef);
  if (!url) throw new Error('The file was uploaded, but Firebase Storage did not return a download URL.');

  return {
    attachmentUrl: url,
    attachmentName: file.name,
    attachmentPath: storagePath,
  };
}

export async function deleteDocument(storagePath) {
  if (!storagePath || !isFirebaseConfigured || !storage) {
    return;
  }
  try {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef);
  } catch {
    // Ignore missing object errors on cleanup
  }
}
