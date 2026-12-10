// Immutable nested-path helpers for CUR multi-step form state.

export function getIn(obj, path) {
  return path.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

export function setIn(obj, path, value) {
  const parts = path.split('.');
  const updateAt = (cur, idx) => {
    const key = parts[idx];
    const isIndex = Array.isArray(cur) || /^\d+$/.test(key);
    const clone = Array.isArray(cur)
      ? [...cur]
      : isIndex && cur == null
        ? []
        : { ...(cur || {}) };
    const k = Array.isArray(clone) ? Number(key) : key;
    clone[k] = idx === parts.length - 1 ? value : updateAt(clone[k], idx + 1);
    return clone;
  };
  return updateAt(obj, 0);
}

// Strip undefined recursively and trim string values for clean Firestore writes.
export function clean(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) {
    return value.map(clean).filter((item) => item !== undefined);
  }
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const cleaned = clean(v);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }
  return value;
}
