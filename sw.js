// Keeps the trip sheet working with no signal. Everything is served from the cache at once;
// when there is a connection the cache is refreshed in the background, so an update shows on the next launch.
const CACHE = "trip-sheet-20261210083352";
const CORE = ["./", "index.html", "airports.json", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("trip-sheet-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const fonts = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (url.origin !== location.origin && !fonts) return;
  const scope = new URL(self.registration.scope).pathname;
  if (req.mode === "navigate" && url.pathname !== scope && url.pathname !== scope + "index.html") return; // other pages on the site load normally
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = req.mode === "navigate" ? "index.html" : req;
    const hit = await c.match(key, { ignoreSearch: req.mode === "navigate" });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response("Offline and not saved yet.", { status: 503 });
  }));
});
