import { CTR_DOCUMENT_CHECKLIST, CTR_DOCUMENT_STATUS } from '../constants';

export function isRealStoredDocument(entry) {
  if (!entry || typeof entry !== 'object') return false;
  if (entry.isPlaceholder || entry.isFake || entry.isDummy) return false;
  return (
    typeof entry.fileName === 'string' &&
    entry.fileName.trim().length > 0 &&
    typeof entry.storagePath === 'string' &&
    entry.storagePath.trim().length > 0 &&
    Number(entry.size) > 0
  );
}

export function computeDocumentSummary(documents = {}) {
  const safeDocs = documents && typeof documents === 'object' ? documents : {};
  const requiredItems = CTR_DOCUMENT_CHECKLIST.filter((item) => item.required);
  const optionalItems = CTR_DOCUMENT_CHECKLIST.filter((item) => !item.required);

  const missingKeys = [];
  let uploadedRequiredCount = 0;

  for (const item of requiredItems) {
    if (isRealStoredDocument(safeDocs[item.key])) {
      uploadedRequiredCount += 1;
    } else {
      missingKeys.push(item.key);
    }
  }

  let uploadedOptionalCount = 0;
  for (const item of optionalItems) {
    if (isRealStoredDocument(safeDocs[item.key])) {
      uploadedOptionalCount += 1;
    }
  }

  const requiredCount = requiredItems.length;
  const missingRequiredCount = missingKeys.length;
  const totalUploadedCount = uploadedRequiredCount + uploadedOptionalCount;

  let status = CTR_DOCUMENT_STATUS.PENDING;
  if (uploadedRequiredCount >= requiredCount && requiredCount > 0) {
    status = CTR_DOCUMENT_STATUS.COMPLETE;
  } else if (uploadedRequiredCount > 0 || uploadedOptionalCount > 0) {
    status = CTR_DOCUMENT_STATUS.PARTIAL;
  }

  return {
    status,
    requiredCount,
    uploadedRequiredCount,
    missingRequiredCount,
    uploadedOptionalCount,
    totalUploadedCount,
    missingKeys,
  };
}
