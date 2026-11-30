// Minimal service worker: lets Android Chrome install the standee as a full-screen app.
// It always fetches from the network, so a re-upload shows up straight away (no stale cache).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => e.respondWith(fetch(e.request)));
