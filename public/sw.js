// Kayuh service worker â€” cache aset statis saja (PRD V2 Â§8).
// Data transaksi, booking, pembayaran, dan auth TIDAK PERNAH di-cache.

const CACHE = "kayuh-static-v1";
const PRECACHE = ["/", "/offline", "/manifest.webmanifest", "/pwa-icon/192", "/pwa-icon/512"];

// Rute yang tidak boleh disentuh service worker sama sekali.
const BYPASS = [/^\/api\//, /^\/auth\//, /supabase/i, /^\/bookings/, /^\/checkout/, /^\/keranjang/, /^\/profile/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (BYPASS.some((re) => re.test(url.pathname))) return;

  // Cache-first untuk aset statis.
  if (url.pathname.startsWith("/_next/static/") || /\.(?:css|js|woff2?|png|jpg|jpeg|svg|webp|ico)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return res;
          })
      )
    );
    return;
  }

  // Network-first untuk navigasi, fallback ke halaman offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline").then((r) => r || caches.match("/")))
    );
  }
});
