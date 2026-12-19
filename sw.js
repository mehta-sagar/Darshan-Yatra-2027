// Offline cache: app files and the map library; map tiles are cached as you browse.
const V = "yatra-v12";
const APP = ["./", "index.html", "css/app.css", "js/app.js", "js/store.js", "js/data.js", "js/geoms.js", "js/research.js", "js/options.js", "js/merge.js", "js/i18n.js", "manifest.webmanifest",
  "icons/icon-192.png", "vendor/maplibre/maplibre-gl.css", "vendor/maplibre/maplibre-gl.mjs", "vendor/maplibre/maplibre-gl-worker.mjs", "vendor/maplibre/maplibre-gl-shared.mjs"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== "tiles2").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (/firestore|googleapis|gstatic|open-meteo|project-osrm|wikipedia|overpass/.test(u.host)) return; // live data: network only
  if (/tile\.openstreetmap|opentopomap|arcgisonline|wikimedia/.test(u.host)) {
    e.respondWith(caches.open("tiles2").then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (u.origin !== self.location.origin || /ntfy|\/sse/.test(u.href)) return; // family sync relay and other sites: never cached
  // app files: network first (so updates show), cache fallback offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(V).then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
