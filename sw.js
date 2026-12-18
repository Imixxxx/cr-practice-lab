// Offline service worker (template: the build fills in the version and the file list).
// Keeps every file of the app on the device and serves from there first, so the installed app
// opens without a network. Game data is not here: it lives in IndexedDB, imported by the user.
const VERSION = "0a8eff5123f5";
const FILES = ["./","NOTICE.txt","assets/index-BFtJtYvO.js","assets/index-C_oHKLgE.css","engine/engine.js","engine/engine.wasm","engine/engine.wasm-runtime.js","engine/worker.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","licenses/crforge-LICENSE.txt","licenses/crforge-NOTICE.txt","manifest.webmanifest"];
const CACHE = "crpractice-" + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("crpractice-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // The page itself: any navigation inside the app's scope is index.html.
      const key = req.mode === "navigate" ? "./" : req;
      const hit = await cache.match(key, { ignoreSearch: true });
      return hit || fetch(req);
    }),
  );
});
