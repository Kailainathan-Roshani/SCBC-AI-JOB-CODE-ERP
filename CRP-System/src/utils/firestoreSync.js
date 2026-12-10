export function isFirebaseConfigured() {
  const apiKey = import.meta.env.VITE_FB_API_KEY;
  const projectId = import.meta.env.VITE_FB_PROJECT_ID;
  return Boolean(
    apiKey &&
      projectId &&
      !apiKey.startsWith("your-") &&
      !projectId.startsWith("your-")
  );
}

export function withTimeout(promise, ms = 2500, label = "Request timed out") {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

const LOCAL_STORAGE_KEY = "crp_local_registrations";

export function loadLocalRegistrations() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getLocalRegistration(id) {
  const all = loadLocalRegistrations();
  return all[id] || null;
}

export function saveLocalRegistration(id, patch) {
  try {
    const all = loadLocalRegistrations();
    const existing = all[id] || {};
    all[id] = { ...existing, ...patch, id };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
    return all[id];
  } catch {
    return null;
  }
}

export function removeLocalRegistration(id) {
  try {
    const all = loadLocalRegistrations();
    delete all[id];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

const LAST_ID_KEY = "crp_last_registration_id";

export function setLastRegistrationId(id) {
  try {
    if (id) localStorage.setItem(LAST_ID_KEY, id);
  } catch {
    // ignore
  }
}

export function getLastRegistrationId() {
  try {
    const last = localStorage.getItem(LAST_ID_KEY);
    if (last) return last;
    const rows = Object.values(loadLocalRegistrations());
    rows.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    return rows[0]?.id || "";
  } catch {
    return "";
  }
}

export function clearLastRegistrationId(id) {
  try {
    if (localStorage.getItem(LAST_ID_KEY) === id) {
      localStorage.removeItem(LAST_ID_KEY);
    }
  } catch {
    // ignore
  }
}
