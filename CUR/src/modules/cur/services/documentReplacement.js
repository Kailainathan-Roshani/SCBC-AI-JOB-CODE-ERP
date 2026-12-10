// Zero-data-loss document replacement workflow (CUR SOP Section 11).

export function sanitizeFileName(fileName) {
  return String(fileName || 'document')
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'document';
}

export function buildStoragePath(applicationId, documentKey, fileName, timestamp = Date.now()) {
  const safeName = sanitizeFileName(fileName);
  return `cur_documents/${applicationId}/${documentKey}/${timestamp}_${safeName}`;
}

/**
 * Mandatory 8-step zero-data-loss replacement process:
 * 1. Upload the new file to a unique storage path.
 * 2. Keep the old document untouched.
 * 3. Wait for upload completion and successful download URL retrieval.
 * 4. Update Firestore document metadata.
 * 5. Record DOCUMENT_REPLACED in cur_activity.
 * 6. Delete the old storage object only after the Firestore update succeeds.
 * 7. If the new upload fails, preserve the old file and existing Firestore metadata.
 * 8. If old-file deletion fails, preserve the new saved state and report a cleanup warning.
 */
export async function executeSafeDocumentReplacement({
  applicationId,
  documentKey,
  currentDocuments,
  targetItem,
  file,
  onProgress,
  uploadFile,
  commitMetadataAndActivity,
  deleteOldFile,
}) {
  if (!targetItem?.path) {
    throw new Error('Original document reference is missing for replacement.');
  }

  const existingList = Array.isArray(currentDocuments?.[documentKey])
    ? currentDocuments[documentKey]
    : [];

  // Steps 1-3: Upload new file to unique path and wait for download URL; old file remains untouched.
  const newMetadata = await uploadFile({
    applicationId,
    documentKey,
    file,
    onProgress,
  });

  const hasTarget = existingList.some((item) => item.path === targetItem.path);
  const nextList = hasTarget
    ? existingList.map((item) => (item.path === targetItem.path ? newMetadata : item))
    : [...existingList, newMetadata];

  const nextDocuments = {
    ...(currentDocuments || {}),
    [documentKey]: nextList,
  };

  // Steps 4-5: Update Firestore metadata and record DOCUMENT_REPLACED in cur_activity.
  try {
    await commitMetadataAndActivity({
      nextDocuments,
      oldItem: targetItem,
      newMetadata,
    });
  } catch (firestoreErr) {
    // Firestore update failed: preserve old file + metadata and best-effort clean up orphaned new upload.
    if (newMetadata?.path && deleteOldFile) {
      try {
        await deleteOldFile(newMetadata.path);
      } catch {
        // Ignore rollback cleanup failure so original Firestore error surfaces clearly.
      }
    }
    throw firestoreErr;
  }

  // Steps 6 & 8: Delete old storage object only after Firestore update succeeds.
  let cleanupWarning = '';
  try {
    await deleteOldFile(targetItem.path);
  } catch (cleanupErr) {
    cleanupWarning =
      `Document metadata was updated with "${newMetadata.name}", ` +
      `but the previous file (${targetItem.name || targetItem.path}) could not be removed from storage: ` +
      `${cleanupErr?.message || 'cleanup error'}.`;
  }

  return {
    metadata: newMetadata,
    documents: nextDocuments,
    cleanupWarning,
  };
}
