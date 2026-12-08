// Document files are kept in this browser's IndexedDB – NOT in Firebase Storage and NOT public.
//
// Why: the app has no login, so there is no way to restrict who can read a Firebase Storage object.
// Putting NIC copies in Storage (or inside Firestore) without authentication would make them readable
// by anyone who knows the project's public config. Only the metadata (name, size, type, category) goes
// to Firestore; the file itself stays on the computer where it was attached.
// Consequence: a file can only be previewed on the same browser/computer it was uploaded from.

const DB_NAME = 'f03-documents';
const STORE = 'files';

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('This browser does not support local document storage.')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open local document storage.'));
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(result?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('Local storage transaction aborted.')); };
  });
}

const key = (appId, docId) => `${appId}/${docId}`;

export const putFile = (appId, docId, blob) => run('readwrite', (s) => s.put(blob, key(appId, docId)));
export const getFile = (appId, docId) => run('readonly', (s) => s.get(key(appId, docId)));
export const deleteFile = (appId, docId) => run('readwrite', (s) => s.delete(key(appId, docId)));
export const hasFile = async (appId, docId) => (await getFile(appId, docId)) instanceof Blob;
