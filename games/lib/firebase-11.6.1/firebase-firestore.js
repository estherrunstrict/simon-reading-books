const PREFIX = 'itdo-game-save:';
const read = (key) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};
const write = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
};
export function getFirestore(app) {
  return { app };
}
export function doc(db, ...segments) {
  return { key: PREFIX + segments.join('/') };
}
export async function getDoc(ref) {
  const data = read(ref.key);
  return { exists: () => data !== null, data: () => data };
}
export async function setDoc(ref, payload, opts) {
  const next = opts && opts.merge ? { ...(read(ref.key) || {}), ...payload } : payload;
  write(ref.key, next);
}
export function onSnapshot() {
  return () => {};
}
