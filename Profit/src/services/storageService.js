import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseConfigured, storage } from '../firebase/config';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
];

export function validateAttachmentFile(file) {
  if (!file) return null;
  if (file.size > MAX_FILE_BYTES) {
    return 'Attachment exceeds 10 MB maximum size.';
  }
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    return 'Unsupported file format. Please upload PDF, PNG, JPG, WEBP, DOC/DOCX, XLSX, or CSV.';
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

  await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  const url = await getDownloadURL(storageRef);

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
