// Legacy cleanup SW — previous builds registered `/sw.js` and only
// unregistered itself. Prefer `/firebase-messaging-sw.js` for push.
self.addEventListener("install", () => {
  self.skipWaiting();
});

// SSR HTML must always come from the network while this SW still exists.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") {
    return;
  }

  event.respondWith(fetch(event.request));
});

self.addEventListener("activate", async (event) => {
  event.waitUntil(
    (async () => {
      await self.registration.unregister();

      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    })()
  );
});
