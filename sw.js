// Keeps the trip sheet working with no signal. The page comes from the network when it can (3 s at most),
// everything else from the cache at once, refreshed in the background.
const CACHE = "trip-sheet-20261210091140";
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
  // The app page itself: newest from the network when there's a signal (3 s at most), the saved copy otherwise.
  if (req.mode === "navigate") {
    e.respondWith(caches.open(CACHE).then(async c => {
      const net = fetch(req, { cache: "no-cache" }).then(r => { if (r && r.ok) c.put("index.html", r.clone()); return r; }).catch(() => null);
      const timeout = new Promise(res => setTimeout(() => res(null), 3000));
      const fresh = await Promise.race([net, timeout]);
      if (fresh) return fresh;
      const hit = await c.match("index.html");
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response("Offline and not saved yet.", { status: 503 });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = req.mode === "navigate" ? "index.html" : req;
    const hit = await c.match(key, { ignoreSearch: req.mode === "navigate" });
    const net = fetch(req, { cache: "no-cache" }).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response("Offline and not saved yet.", { status: 503 });
  }));
});
