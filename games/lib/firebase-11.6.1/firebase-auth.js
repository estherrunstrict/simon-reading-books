const USER = { uid: 'local' };
export function getAuth(app) {
  return { app, currentUser: USER };
}
export async function signInAnonymously() {
  return { user: USER };
}
export async function signInWithCustomToken() {
  return { user: USER };
}
export function onAuthStateChanged(auth, cb) {
  Promise.resolve().then(() => cb(USER));
  return () => {};
}
