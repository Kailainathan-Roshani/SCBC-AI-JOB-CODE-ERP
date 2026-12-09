// TEST HARNESS ONLY – a tiny in-memory stand-in for the parts of "firebase/firestore" this app uses, persisted to
// localStorage so a page refresh keeps the data. It lets the UI be exercised end-to-end without a Firebase project.
// It does NOT enforce firestore.rules and is NOT used by the real build (see vite.fake.config.js).
class Ts { constructor(d) { this.d = d; } toDate() { return this.d; } }
const KEY = 'fake-firestore-v1';
let tick = 0;
const now = () => { tick = Math.max(tick + 1, Date.now()); return new Ts(new Date(tick)); };
const reviver = (k, v) => (v && typeof v === 'object' && v.__ts ? new Ts(new Date(v.__ts)) : v);
const replacer = function (k, v) { return this[k] instanceof Ts ? { __ts: this[k].d.toISOString() } : v; };

let store = {};
try { store = JSON.parse(localStorage.getItem(KEY) || '{}', reviver); } catch { store = {}; }
const listeners = new Set();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store, replacer)); } catch { /* ignore */ } };
const colMap = (name) => (store[name] ||= {});
const clone = (o) => JSON.parse(JSON.stringify(o, replacer), reviver);
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
const fill = (v) => {
  if (v && v.__serverTs) return now();
  if (Array.isArray(v)) return v.map(fill);
  if (v && typeof v === 'object' && !(v instanceof Ts)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)]));
  return v;
};
const snapOf = (col, id, data) => ({ id, exists: () => data !== undefined, data: () => (data === undefined ? undefined : clone(data)), ref: { type: 'doc', col, id } });
const notify = () => { persist(); listeners.forEach((l) => l()); };
let idn = 0;
const genId = () => `fake${Date.now().toString(36)}${(idn++).toString(36)}`;

export const getFirestore = () => ({ fake: true });
export const connectFirestoreEmulator = () => {};
export const serverTimestamp = () => ({ __serverTs: true });
export const collection = (_db, name) => ({ type: 'col', name });
export const doc = (a, b, c) => (a.type === 'col' ? { type: 'doc', col: a.name, id: genId() } : { type: 'doc', col: b, id: c || genId() });
export const orderBy = (field, dir = 'asc') => ({ k: 'order', field, dir });
export const where = (field, op, val) => ({ k: 'where', field, op, val });
export const limit = (n) => ({ k: 'limit', n });
export const query = (c, ...constraints) => ({ type: 'query', col: c.name, constraints });

function run(q) {
  let rows = Object.entries(colMap(q.col)).map(([id, data]) => ({ id, data }));
  const cs = q.constraints || [];
  for (const c of cs) if (c.k === 'where') rows = rows.filter((r) => getPath(r.data, c.field) === c.val);
  for (const c of cs.filter((x) => x.k === 'order')) {
    rows.sort((a, b) => {
      const x = getPath(a.data, c.field); const y = getPath(b.data, c.field);
      const xv = x instanceof Ts ? x.d.getTime() : x; const yv = y instanceof Ts ? y.d.getTime() : y;
      return (xv > yv ? 1 : xv < yv ? -1 : 0) * (c.dir === 'desc' ? -1 : 1);
    });
  }
  const lim = cs.find((x) => x.k === 'limit');
  if (lim) rows = rows.slice(0, lim.n);
  return rows.map((r) => snapOf(q.col, r.id, r.data));
}
const querySnap = (q) => { const docs = run(q); return { docs, empty: docs.length === 0, size: docs.length }; };

export function onSnapshot(target, cb) {
  const emit = () => (target.type === 'doc' ? cb(snapOf(target.col, target.id, colMap(target.col)[target.id])) : cb(querySnap(target.type === 'col' ? { col: target.name } : target)));
  listeners.add(emit);
  Promise.resolve().then(emit);
  return () => listeners.delete(emit);
}
export const getDocs = async (q) => querySnap(q.type === 'col' ? { col: q.name } : q);

function applyOps(ops) {
  for (const o of ops) {
    const m = colMap(o.col);
    if (o.type === 'set') m[o.id] = fill(o.data);
    if (o.type === 'update') {
      if (!m[o.id]) throw Object.assign(new Error('No document to update'), { code: 'not-found' });
      m[o.id] = { ...m[o.id], ...fill(o.data) };
    }
    if (o.type === 'delete') delete m[o.id];
  }
  notify();
}
const writer = (ops) => ({
  set: (ref, data) => ops.push({ type: 'set', col: ref.col, id: ref.id, data }),
  update: (ref, data) => ops.push({ type: 'update', col: ref.col, id: ref.id, data }),
  delete: (ref) => ops.push({ type: 'delete', col: ref.col, id: ref.id }),
});
export function writeBatch() {
  const ops = []; const w = writer(ops);
  return { ...w, commit: async () => applyOps(ops) };
}
export async function runTransaction(_db, fn) {
  const ops = []; const w = writer(ops);
  await fn({ ...w, get: async (ref) => snapOf(ref.col, ref.id, colMap(ref.col)[ref.id]) });
  applyOps(ops);
}
export const updateDoc = async (ref, data) => applyOps([{ type: 'update', col: ref.col, id: ref.id, data }]);
export const setDoc = async (ref, data) => applyOps([{ type: 'set', col: ref.col, id: ref.id, data }]);
export const deleteDoc = async (ref) => applyOps([{ type: 'delete', col: ref.col, id: ref.id }]);
