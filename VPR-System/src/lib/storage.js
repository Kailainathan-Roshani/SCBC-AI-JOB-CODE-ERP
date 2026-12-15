import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

const CHUNK_SIZE = 700000; // Safe margin under Firestore 1 MiB document limit
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB max per file on free Spark tier
const FIRESTORE_PREFIX = 'firestore://vpr_files/';

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads a file to Cloud Firestore (Spark free-plan compatible, chunked under vpr_files).
 * Returns metadata matching the VPR documents schema.
 */
export async function uploadFile(file, folder = 'vpr_documents', onProgress = () => {}) {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Please update your .env file.');
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File exceeds 5 MB limit for Firestore free-tier storage.');
  }

  onProgress(5);
  const dataUrl = await readFileAsDataURL(file);
  const totalChunks = Math.max(1, Math.ceil(dataUrl.length / CHUNK_SIZE));
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`;

  await setDoc(doc(db, 'vpr_files', fileId), {
    folder,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    chunkCount: totalChunks,
    uploadedAt: new Date().toISOString(),
  });

  for (let idx = 0; idx < totalChunks; idx += 1) {
    const chunk = dataUrl.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
    await setDoc(doc(db, 'vpr_files', fileId, 'chunks', String(idx)), {
      index: idx,
      data: chunk,
    });
    onProgress(Math.round(((idx + 1) / totalChunks) * 100));
  }

  const storagePath = `${FIRESTORE_PREFIX}${fileId}`;
  return {
    fileName: file.name,
    storagePath,
    downloadURL: storagePath,
    fileId,
    chunkCount: totalChunks,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    uploadedAt: new Date().toISOString(),
  };
}

export async function getDownloadURL(storagePath) {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured.');
  }

  if (!String(storagePath || '').startsWith(FIRESTORE_PREFIX)) {
    return String(storagePath || '');
  }

  const fileId = storagePath.slice(FIRESTORE_PREFIX.length);
  const metaSnap = await getDoc(doc(db, 'vpr_files', fileId));
  if (!metaSnap.exists()) {
    throw new Error('Uploaded file record was not found in Firestore.');
  }

  const { chunkCount = 1 } = metaSnap.data();
  const parts = [];
  for (let idx = 0; idx < chunkCount; idx += 1) {
    const chunkSnap = await getDoc(doc(db, 'vpr_files', fileId, 'chunks', String(idx)));
    if (!chunkSnap.exists()) {
      throw new Error('Uploaded file data is incomplete in Firestore.');
    }
    parts.push(chunkSnap.data().data || '');
  }

  const blob = dataUrlToBlob(parts.join(''));
  return URL.createObjectURL(blob);
}

export async function openStoredFile(docItem) {
  const target = docItem?.downloadURL || docItem?.storagePath;
  if (!target) return;

  if (!target.startsWith(FIRESTORE_PREFIX)) {
    window.open(target, '_blank', 'noopener,noreferrer');
    return;
  }

  const blobUrl = await getDownloadURL(target);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = docItem?.fileName || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}
