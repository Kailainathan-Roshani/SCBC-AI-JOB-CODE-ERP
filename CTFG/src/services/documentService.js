import { COLLECTIONS, STORAGE_PATHS } from './firebase/collections';
import { createRecord, deleteRecord } from './firebase/firestoreHelpers';
import { uploadFileToStorage, deleteFileFromStorage } from './firebase/storageHelpers';

const CATEGORY_TO_STORAGE_PATH = {
  'NIC Copy': STORAGE_PATHS.CUSTOMER_DOCUMENTS,
  'Business Registration': STORAGE_PATHS.CUSTOMER_DOCUMENTS,
  'Financial Statement': STORAGE_PATHS.APPLICATION_DOCUMENTS,
  'Bank Statement': STORAGE_PATHS.APPLICATION_DOCUMENTS,
  'Guarantee Agreement': STORAGE_PATHS.GUARANTEE_DOCUMENTS,
  'Employee Document': STORAGE_PATHS.EMPLOYEE_DOCUMENTS,
  'Supporting Document': STORAGE_PATHS.APPLICATION_DOCUMENTS,
};

export const uploadAndCreateDocument = async (
  file,
  metadata,
  { onProgress, actor } = {}
) => {
  const storageBase =
    metadata.storageFolder ||
    CATEGORY_TO_STORAGE_PATH[metadata.category] ||
    STORAGE_PATHS.APPLICATION_DOCUMENTS;

  const uploaded = await uploadFileToStorage(file, storageBase, { onProgress });

  return createRecord(
    COLLECTIONS.DOCUMENTS,
    {
      ...metadata,
      fileName: uploaded.fileName,
      fileSize: uploaded.fileSize,
      contentType: uploaded.contentType,
      storagePath: uploaded.storagePath,
      downloadUrl: uploaded.downloadUrl,
    },
    actor
  );
};

export const removeDocumentAndFile = async (docRecord, actor) => {
  if (docRecord.storagePath) {
    try {
      await deleteFileFromStorage(docRecord.storagePath);
    } catch {
      // Proceed to remove metadata record even if storage object was already cleaned
    }
  }
  return deleteRecord(COLLECTIONS.DOCUMENTS, docRecord.id, docRecord.fileName, actor);
};
