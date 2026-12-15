// Local browser-storage shim for Gemini Canvas games hosted on the blog (no external Firebase requests).
if (typeof globalThis.__firebase_config === 'undefined') {
  globalThis.__firebase_config = JSON.stringify({ local: true });
}
export function initializeApp(config) {
  return { config };
}
