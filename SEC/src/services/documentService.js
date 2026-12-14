
import {
  COLLECTIONS,
  createRecord,
  updateRecord,
  deleteRecord,
  logActivity,
  emitNotification,
} from '../firebase/firestore';

import {
  uploadFileToStorage,
  deleteFileFromStorage,
} from '../firebase/storage';

import {
  validateDocumentFile,
  DEFAULT_MAX_DOCUMENT_SIZE_MB,
} from '../utils/validators';

import { getTodayIso } from '../utils/formatters';

export const DOCUMENT_CATEGORIES = [
  'Board Resolution',
  'Meeting Minutes',
  'Agenda & Notice',
  'Appointment Record',
  'Statutory Filing',
  'Supporting Document',
  'Other',
];

export async function uploadDocumentRecord(
  file,
  metadata,
  onProgress,
  maxSizeMb = DEFAULT_MAX_DOCUMENT_SIZE_MB
) {
  const check = validateDocumentFile(file, maxSizeMb);

  if (!check.valid) {
    throw new Error(check.error);
  }

  const folder = metadata.companyId || 'general';

  // Upload actual file to Cloudinary
  const uploaded = await uploadFileToStorage(
    file,
    folder,
    onProgress
  );

  const payload = {
    documentRef: String(metadata.documentRef || '').trim(),
    title: String(metadata.title || file.name).trim(),
    category: metadata.category || 'Supporting Document',

    companyId: metadata.companyId || '',
    companyName: String(metadata.companyName || '').trim(),

    meetingId: metadata.meetingId || '',
    meetingTitle: String(metadata.meetingTitle || '').trim(),

    resolutionId: metadata.resolutionId || '',
    resolutionTitle: String(metadata.resolutionTitle || '').trim(),

    uploadDate: metadata.uploadDate || getTodayIso(),

    fileName: uploaded.fileName,
    fileType: check.extension.toUpperCase(),
    mimeType: uploaded.mimeType,
    fileSize: uploaded.fileSize,

    storagePath: uploaded.storagePath,
    downloadUrl: uploaded.downloadUrl,

    // Cloudinary information
    storageProvider: 'cloudinary',
    resourceType: uploaded.resourceType,

    notes: String(metadata.notes || '').trim(),
  };

  try {
    const record = await createRecord(
      COLLECTIONS.DOCUMENTS,
      payload
    );

    await logActivity({
      eventType: 'Document Uploaded',
      entityType: 'document',
      entityId: record.id,
      entityLabel: payload.title,
      companyId: payload.companyId,
      companyName: payload.companyName,
      details: `${payload.fileName} (${payload.category})`,
    });

    await emitNotification({
      category: 'Document Upload',
      title: `Document Uploaded: ${payload.title}`,
      message: `${payload.fileName} saved to Cloudinary (${payload.category}).`,
      relatedType: 'document',
      relatedId: record.id,
      companyId: payload.companyId,
      severity: 'info',
    });

    return record;
  } catch (error) {
    // Prevent an orphaned Cloudinary file if Firestore save fails
    try {
      await deleteFileFromStorage(
        uploaded.storagePath,
        uploaded.resourceType
      );
    } catch (cleanupError) {
      console.error('Cloudinary cleanup failed:', cleanupError);
    }

    throw error;
  }
}

export async function updateDocumentMetadata(id, metadata) {
  const payload = {
    documentRef: String(metadata.documentRef || '').trim(),
    title: String(metadata.title || '').trim(),
    category: metadata.category || 'Supporting Document',

    companyId: metadata.companyId || '',
    companyName: String(metadata.companyName || '').trim(),

    meetingId: metadata.meetingId || '',
    meetingTitle: String(metadata.meetingTitle || '').trim(),

    resolutionId: metadata.resolutionId || '',
    resolutionTitle: String(metadata.resolutionTitle || '').trim(),

    uploadDate: metadata.uploadDate || getTodayIso(),
    notes: String(metadata.notes || '').trim(),
  };

  const updated = await updateRecord(
    COLLECTIONS.DOCUMENTS,
    id,
    payload,
    `update-doc-${id}`
  );

  await logActivity({
    eventType: 'Document Updated',
    entityType: 'document',
    entityId: id,
    entityLabel: payload.title,
    companyId: payload.companyId,
    companyName: payload.companyName,
  });

  return updated;
}

export async function deleteDocumentRecord(docRecord) {
  // Delete Cloudinary file only for new Cloudinary documents.
  // Legacy Firebase Storage records are not sent to Cloudinary.
  if (
    docRecord.storagePath &&
    docRecord.storageProvider === 'cloudinary'
  ) {
    await deleteFileFromStorage(
      docRecord.storagePath,
      docRecord.resourceType || 'raw'
    );
  }

  await deleteRecord(
    COLLECTIONS.DOCUMENTS,
    docRecord.id
  );

  await logActivity({
    eventType: 'Document Deleted',
    entityType: 'document',
    entityId: docRecord.id,
    entityLabel: docRecord.title || docRecord.fileName || docRecord.id,
    companyId: docRecord.companyId || '',
    companyName: docRecord.companyName || '',
  });
}
