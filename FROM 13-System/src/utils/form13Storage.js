import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { db, storage } from "../firebase.js";
import { isFirebaseConfigured, withTimeout } from "./firestoreSync.js";
import {
  ALLOWED_FORM13_EXTENSIONS,
  ALLOWED_FORM13_MIME_TYPES,
  MAX_FORM13_FILE_SIZE,
  getTodayIsoDate,
} from "./form13Validation.js";

const FORM13_COLLECTION = "form13Applications";
const LOCAL_STORAGE_KEY = "crp_form13_applications";
const IDB_NAME = "form13_files_db";
const IDB_STORE = "files";
const CHUNK_SIZE = 700000;

function openFilesDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(IDB_STORE)) {
        database.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}

async function saveFileToIndexedDb(storageKey, dataUrl) {
  const database = await openFilesDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(dataUrl, storageKey);
    tx.oncomplete = () => {
      database.close();
      resolve();
    };
    tx.onerror = () => {
      database.close();
      reject(tx.error || new Error("Failed to store file locally"));
    };
  });
}

async function loadFileFromIndexedDb(storageKey) {
  const database = await openFilesDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(storageKey);
    req.onsuccess = () => {
      database.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      database.close();
      reject(req.error || new Error("Failed to read local file"));
    };
  });
}

async function deleteApplicationFilesFromIndexedDb(applicationId) {
  if (typeof indexedDB === "undefined") return;
  try {
    const database = await openFilesDb();
    await new Promise((resolve) => {
      const tx = database.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        if (String(cursor.key).startsWith(`${applicationId}/`)) {
          cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => {
        database.close();
        resolve();
      };
    });
  } catch {
    // Ignore IndexedDB cleanup errors
  }
}

export function loadLocalForm13Map() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getLocalForm13(id) {
  const all = loadLocalForm13Map();
  return all[id] || null;
}

function stripOversizedDataUrls(record) {
  if (!record?.documents) return record;
  const compactDocs = {};
  for (const [k, docVal] of Object.entries(record.documents)) {
    if (
      docVal &&
      typeof docVal.url === "string" &&
      docVal.url.startsWith("data:") &&
      docVal.url.length > 50000
    ) {
      compactDocs[k] = { ...docVal, url: "local-metadata-only://oversized" };
    } else {
      compactDocs[k] = docVal;
    }
  }
  return { ...record, documents: compactDocs };
}

export function saveLocalForm13(id, patch) {
  const all = loadLocalForm13Map();
  const existing = all[id] || {};
  const merged = {
    ...existing,
    ...patch,
    id,
    updatedAt: Date.now(),
  };
  all[id] = merged;

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
    return merged;
  } catch {
    try {
      const compacted = {};
      for (const [k, rec] of Object.entries(all)) {
        compacted[k] = stripOversizedDataUrls(rec);
      }
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(compacted));
      return compacted[id];
    } catch {
      return null;
    }
  }
}

export function deleteLocalForm13(id) {
  try {
    const all = loadLocalForm13Map();
    if (all[id]) {
      delete all[id];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
    }
    return true;
  } catch {
    return false;
  }
}

export function getSortedLocalForm13List() {
  const rows = Object.values(loadLocalForm13Map());
  rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  return rows;
}

export function getTimestampMillis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.toDate === "function") return value.toDate().getTime();
  if (typeof value === "number") return value;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Generates a unique reference number in QCRP-2026-XXXX format.
 */
export function generateForm13Reference(existingRefs = []) {
  const refSet = new Set(existingRefs.filter(Boolean));
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let num;
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const arr = new Uint16Array(1);
      crypto.getRandomValues(arr);
      num = 1000 + (arr[0] % 9000);
    } else {
      num = Math.floor(1000 + Math.random() * 9000);
    }
    const candidate = `QCRP-2026-${num}`;
    if (!refSet.has(candidate)) return candidate;
  }
  return `QCRP-2026-${String(Date.now()).slice(-4)}`;
}

/**
 * Subscribes to Form 13 applications from Firestore with localStorage fallback.
 */
export function subscribeForm13Applications({ onData, onError }) {
  const firebaseReady = isFirebaseConfigured();
  if (!firebaseReady) {
    onData(getSortedLocalForm13List());
    return () => {};
  }

  let settled = false;
  const fallbackTimer = setTimeout(() => {
    if (!settled) {
      onData(getSortedLocalForm13List());
    }
  }, 3500);

  const unsubscribe = onSnapshot(
    collection(db, FORM13_COLLECTION),
    (snapshot) => {
      settled = true;
      clearTimeout(fallbackTimer);

      const remoteMap = new Map();
      snapshot.docs.forEach((docSnap) => {
        remoteMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
      });

      // Merge any local-only drafts so nothing created offline disappears
      const localList = getSortedLocalForm13List();
      localList.forEach((localItem) => {
        if (!remoteMap.has(localItem.id)) {
          remoteMap.set(localItem.id, localItem);
        }
      });

      const merged = Array.from(remoteMap.values());
      merged.sort(
        (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      );
      onData(merged);
    },
    (err) => {
      settled = true;
      clearTimeout(fallbackTimer);
      onData(getSortedLocalForm13List());
      if (onError) {
        const isPerm =
          err?.code === "permission-denied" ||
          /permission/i.test(err?.message || "");
        onError(
          isPerm
            ? "Firestore permission denied — running in Local Mode. Publish firestore.rules & storage.rules in your Firebase Console to enable cloud sync."
            : err?.message || "Using local storage (Firestore unavailable)."
        );
      }
    }
  );

  return () => {
    clearTimeout(fallbackTimer);
    unsubscribe();
  };
}

/**
 * Creates a new Form 13 draft application with QCRP-2026-XXXX reference.
 */
export async function createForm13Draft(existingRefs = []) {
  const refNo = generateForm13Reference(existingRefs);
  const initialRecord = {
    refNo,
    status: "Draft",
    formData: {
      submissionDate: getTodayIsoDate(),
    },
    documents: {},
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured()) {
    const localId = `local-f13-${refNo.split("-").pop()}-${Date.now().toString(36)}`;
    saveLocalForm13(localId, initialRecord);
    return localId;
  }

  try {
    const docRef = await withTimeout(
      addDoc(collection(db, FORM13_COLLECTION), {
        refNo,
        status: "Draft",
        formData: initialRecord.formData,
        documents: {},
        createdAt: serverTimestamp(),
      }),
      3000,
      "Firestore create timed out"
    );
    saveLocalForm13(docRef.id, initialRecord);
    return docRef.id;
  } catch {
    const localId = `local-f13-${refNo.split("-").pop()}-${Date.now().toString(36)}`;
    saveLocalForm13(localId, initialRecord);
    return localId;
  }
}

export async function loadForm13Application(id) {
  const localRecord = getLocalForm13(id);

  if (!isFirebaseConfigured() || id.startsWith("local-")) {
    return localRecord;
  }

  try {
    const snap = await withTimeout(
      getDoc(doc(db, FORM13_COLLECTION, id)),
      3000,
      "Firestore load timed out"
    );
    if (!snap.exists()) {
      return localRecord;
    }
    const remoteData = { id: snap.id, ...snap.data() };
    saveLocalForm13(id, remoteData);
    return remoteData;
  } catch {
    return localRecord;
  }
}

export async function saveForm13Application(id, patch) {
  if (!id) return { cloudSynced: false };
  saveLocalForm13(id, patch);

  if (!isFirebaseConfigured() || id.startsWith("local-")) {
    return { cloudSynced: false };
  }

  await withTimeout(
    setDoc(doc(db, FORM13_COLLECTION, id), patch, { merge: true }),
    3000,
    "Save timed out"
  );
  return { cloudSynced: true };
}

export async function deleteForm13Application(itemOrId) {
  const id = typeof itemOrId === "string" ? itemOrId : itemOrId?.id;
  if (!id) return { cloudDeleted: false };

  deleteLocalForm13(id);
  await deleteApplicationFilesFromIndexedDb(id);

  if (!isFirebaseConfigured() || id.startsWith("local-") || !db) {
    return { cloudDeleted: false };
  }

  const docs = typeof itemOrId === "object" ? itemOrId?.documents || {} : {};
  if (storage) {
    await Promise.allSettled(
      Object.values(docs)
        .filter((d) => d?.storagePath)
        .map((d) => deleteObject(ref(storage, d.storagePath)))
    );
  }

  try {
    const chunksSnap = await withTimeout(
      getDocs(collection(db, FORM13_COLLECTION, id, "fileChunks")),
      3000,
      "Timed out listing file chunks"
    );
    await Promise.allSettled(
      chunksSnap.docs.map((chunkDoc) => deleteDoc(chunkDoc.ref))
    );
  } catch {
    // Continue deleting main document even if chunks cleanup fails
  }

  await withTimeout(
    deleteDoc(doc(db, FORM13_COLLECTION, id)),
    3000,
    "Delete timed out"
  );
  return { cloudDeleted: true };
}

export function validateForm13File(file) {
  if (!file) return "No file selected.";
  const lowerName = (file.name || "").toLowerCase();
  const hasValidExt = ALLOWED_FORM13_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasValidMime =
    !file.type || ALLOWED_FORM13_MIME_TYPES.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return "Only PDF, JPG, or PNG files are allowed.";
  }
  if (file.size > MAX_FORM13_FILE_SIZE) {
    return "File size must be 5MB or less.";
  }
  return "";
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function uploadViaFirebaseStorage(applicationId, docKey, file, onProgress) {
  return new Promise((resolve, reject) => {
    if (!storage) {
      reject(new Error("Firebase Storage is not initialized"));
      return;
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `form13/${applicationId}/${docKey}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || "application/octet-stream",
    });

    const timeoutId = setTimeout(() => {
      task.cancel();
      reject(new Error("Firebase Storage upload timed out"));
    }, 8000);

    task.on(
      "state_changed",
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 95
          );
          onProgress(pct);
        }
      },
      (err) => {
        clearTimeout(timeoutId);
        reject(err);
      },
      async () => {
        clearTimeout(timeoutId);
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          if (onProgress) onProgress(100);
          resolve({
            url: downloadUrl,
            name: file.name,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
            storagePath,
            provider: "firebase-storage",
            uploadedAt: Date.now(),
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

async function uploadViaFirestoreChunks(applicationId, docKey, file, onProgress) {
  const dataUrl = await readFileAsDataURL(file);
  const totalChunks = Math.max(1, Math.ceil(dataUrl.length / CHUNK_SIZE));

  for (let idx = 0; idx < totalChunks; idx += 1) {
    const chunk = dataUrl.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
    await withTimeout(
      setDoc(
        doc(
          db,
          FORM13_COLLECTION,
          applicationId,
          "fileChunks",
          `${docKey}_${idx}`
        ),
        {
          key: docKey,
          index: idx,
          data: chunk,
        }
      ),
      6000,
      "Timed out uploading file chunk"
    );
    if (onProgress) {
      onProgress(Math.round(((idx + 1) / totalChunks) * 95));
    }
  }

  if (onProgress) onProgress(100);
  return {
    url: `firestore-form13://${docKey}`,
    name: file.name,
    size: file.size,
    mimeType: file.type || "application/octet-stream",
    chunkCount: totalChunks,
    provider: "firestore-chunks",
    uploadedAt: Date.now(),
  };
}

/**
 * Uploads a Form 13 supporting document to Firebase Storage (with Firestore/local fallback).
 */
export async function uploadForm13Document(
  applicationId,
  docKey,
  file,
  existingDocs = {},
  onProgress
) {
  const validationErr = validateForm13File(file);
  if (validationErr) {
    throw new Error(validationErr);
  }

  if (onProgress) onProgress(5);

  let docRecord = null;

  if (isFirebaseConfigured() && !applicationId.startsWith("local-")) {
    try {
      docRecord = await uploadViaFirebaseStorage(
        applicationId,
        docKey,
        file,
        onProgress
      );
    } catch {
      // Fallback to Firestore chunked storage if Firebase Storage bucket rules/plan reject upload
      try {
        docRecord = await uploadViaFirestoreChunks(
          applicationId,
          docKey,
          file,
          onProgress
        );
      } catch {
        docRecord = null;
      }
    }
  }

  if (!docRecord) {
    const dataUrl = await readFileAsDataURL(file);
    const idbKey = `${applicationId}/${docKey}`;
    try {
      await saveFileToIndexedDb(idbKey, dataUrl);
      if (onProgress) onProgress(100);
      docRecord = {
        url: `idb-form13://${idbKey}`,
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        provider: "indexeddb",
        uploadedAt: Date.now(),
      };
    } catch {
      if (onProgress) onProgress(100);
      docRecord = {
        url: dataUrl,
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        provider: "local",
        uploadedAt: Date.now(),
      };
    }
  }

  const nextDocs = { ...existingDocs, [docKey]: docRecord };
  try {
    await saveForm13Application(applicationId, { documents: nextDocs });
  } catch {
    // Local storage already updated in saveForm13Application; ignore if offline
  }

  return docRecord;
}

export async function openForm13Document(applicationId, docKey, docRecord) {
  const url = docRecord?.url;
  if (!url) return;

  if (url.startsWith("firestore-form13://")) {
    if (!db) {
      throw new Error("Firestore is not configured.");
    }
    const chunkCount = docRecord?.chunkCount || 1;
    const parts = [];
    for (let idx = 0; idx < chunkCount; idx += 1) {
      const snap = await withTimeout(
        getDoc(
          doc(
            db,
            FORM13_COLLECTION,
            applicationId,
            "fileChunks",
            `${docKey}_${idx}`
          )
        ),
        5000,
        "Timed out loading document"
      );
      if (!snap.exists()) {
        throw new Error("Document data not found in Firestore.");
      }
      parts.push(snap.data().data || "");
    }
    const blob = dataUrlToBlob(parts.join(""));
    const blobUrl = URL.createObjectURL(blob);
    triggerBrowserOpen(blobUrl, docRecord?.name || docKey, true);
    return;
  }

  if (url.startsWith("idb-form13://")) {
    const idbKey = url.slice("idb-form13://".length);
    const dataUrl = await loadFileFromIndexedDb(idbKey);
    if (!dataUrl) {
      throw new Error("Local file data not found in browser storage.");
    }
    const blob = dataUrlToBlob(dataUrl);
    const blobUrl = URL.createObjectURL(blob);
    triggerBrowserOpen(blobUrl, docRecord?.name || docKey, true);
    return;
  }

  if (url.startsWith("data:")) {
    const blob = dataUrlToBlob(url);
    const blobUrl = URL.createObjectURL(blob);
    triggerBrowserOpen(blobUrl, docRecord?.name || docKey, true);
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

function triggerBrowserOpen(blobUrl, filename, revokeLater = false) {
  const link = document.createElement("a");
  link.href = blobUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeLater) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }
}
