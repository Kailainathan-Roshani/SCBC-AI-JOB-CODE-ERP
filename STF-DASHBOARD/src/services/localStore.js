const DB_NAME = 'stf_sscl_dashboard_db';
const DB_VERSION = 1;

const STORES = [
  'companies',
  'staff',
  'stfFilings',
  'filingPeriodLocks',
  'documents',
  'notifications',
  'auditLogs',
  'stfTaxRules',
  'appSettings',
  'localFiles',
];

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function idbGetAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut(storeName, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(item);
    req.onsuccess = () => resolve(item);
    req.onerror = () => reject(req.error);
  });
}

export async function idbDelete(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(id);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSaveFileBlob(fileId, fileBlob, meta = {}) {
  const arrayBuffer = await fileBlob.arrayBuffer();
  return idbPut('localFiles', {
    id: fileId,
    name: fileBlob.name || meta.fileName || 'document',
    type: fileBlob.type || meta.mimeType || 'application/octet-stream',
    size: fileBlob.size || arrayBuffer.byteLength,
    buffer: arrayBuffer,
    savedAt: new Date().toISOString(),
  });
}

export async function idbGetFileBlob(fileId) {
  const record = await idbGet('localFiles', fileId);
  if (!record || !record.buffer) return null;
  return new Blob([record.buffer], { type: record.type || 'application/octet-stream' });
}

export async function idbDeleteFileBlob(fileId) {
  return idbDelete('localFiles', fileId);
}
