import { COLLECTIONS } from '../firebase/collections';
import {
  generateId,
  listRecords,
  removeRecord,
  saveRecord,
  subscribeCollection,
  updateRecord,
} from './firestoreService';
import {
  deleteDocumentBinary,
  resolveDocumentPreviewUrl,
  uploadDocumentBinary,
} from './storageService';
import { logAuditEvent } from './auditService';
import { createNotification } from './notificationService';

export const DOCUMENT_TYPES = [
  'Sales Summary / Turnover Summary',
  'VAT Return Copy',
  'Bank Statement',
  'Payment Receipt',
  'SSCL Registration Certificate',
  'Additional Supporting Documents',
];

export function subscribeDocuments(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.DOCUMENTS,
    (items) => cb([...items].sort((a, b) => new Date(b.uploadDate || b.createdAt || 0) - new Date(a.uploadDate || a.createdAt || 0))),
    onErr
  );
}

export async function listDocuments() {
  const items = await listRecords(COLLECTIONS.DOCUMENTS);
  return items.sort((a, b) => new Date(b.uploadDate || b.createdAt || 0) - new Date(a.uploadDate || a.createdAt || 0));
}

export async function uploadAndSaveDocument({
  file,
  documentType,
  companyName,
  tinNumber,
  relatedFilingId = '',
  onProgress,
}) {
  const documentId = generateId('doc');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `stf-documents/${tinNumber || 'general'}/${relatedFilingId || 'unlinked'}/${documentId}_${safeName}`;

  const uploadResult = await uploadDocumentBinary({
    file,
    documentId,
    storagePath,
    onProgress,
  });

  const metadata = {
    id: documentId,
    documentType,
    companyName: companyName || '',
    tinNumber: tinNumber || '',
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
    uploadDate: new Date().toISOString(),
    uploadedBy: 'System',
    uploadedByStaffId: '',
    relatedFilingId,
    storageProvider: uploadResult.storageProvider,
    storagePath: uploadResult.storagePath,
    downloadUrl: uploadResult.downloadUrl || '',
    isLocalFallback: uploadResult.isLocalFallback,
  };

  const saved = await saveRecord(COLLECTIONS.DOCUMENTS, documentId, metadata, { isNew: true });

  await logAuditEvent({
    action: 'Document Uploaded',
    relatedRecord: `${file.name} (${documentType})`,
    staffName: 'System',
    staffId: '',
    description: `Uploaded ${documentType} "${file.name}" for ${companyName || 'company'} via ${uploadResult.storageProvider}.`,
  });

  await createNotification({
    title: 'Document Uploaded',
    message: `${file.name} (${documentType}) uploaded for ${companyName || tinNumber || 'filing'}.`,
    type: 'info',
    relatedFilingId,
    staffName: 'System',
  });

  return saved;
}

export async function linkDocumentsToFiling(documentIds, filingId, companyName, tinNumber) {
  await Promise.all(
    documentIds.map((docId) =>
      updateRecord(COLLECTIONS.DOCUMENTS, docId, {
        relatedFilingId: filingId,
        companyName,
        tinNumber,
      })
    )
  );
}

export async function getDocumentPreview(docRecord) {
  return resolveDocumentPreviewUrl(docRecord);
}

export async function downloadDocument(docRecord) {
  const preview = await resolveDocumentPreviewUrl(docRecord);
  if (!preview?.url) {
    throw new Error('File binary is unavailable in the current storage provider.');
  }
  const a = document.createElement('a');
  a.href = preview.url;
  a.download = docRecord.fileName || 'stf-document';
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (preview.revokeAfter) {
    setTimeout(() => URL.revokeObjectURL(preview.url), 10000);
  }
}

export async function deleteDocument(docRecord) {
  await deleteDocumentBinary(docRecord);
  await removeRecord(COLLECTIONS.DOCUMENTS, docRecord.id);

  await logAuditEvent({
    action: 'Document Deleted',
    relatedRecord: `${docRecord.fileName} (${docRecord.documentType})`,
    staffName: 'System',
    staffId: '',
    description: `Deleted document "${docRecord.fileName}" (${docRecord.documentType}).`,
  });
  return true;
}
