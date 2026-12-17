export function getAtPath(obj, path, fallback = undefined) {
  if (!obj || !path) return fallback;
  const parts = Array.isArray(path) ? path : String(path).split('.');
  let current = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') {
      return fallback;
    }
    current = current[part];
  }
  return current === undefined ? fallback : current;
}

export function setAtPath(obj, path, value) {
  const parts = Array.isArray(path) ? path : String(path).split('.');
  if (parts.length === 0) return obj;

  const clone = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cursor = clone;

  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    const nextVal = cursor[key];
    cursor[key] = Array.isArray(nextVal)
      ? [...nextVal]
      : nextVal && typeof nextVal === 'object'
        ? { ...nextVal }
        : {};
    cursor = cursor[key];
  }

  cursor[parts[parts.length - 1]] = value;
  return clone;
}
