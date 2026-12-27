// Service worker بسيط: يمر على الشبكة دايمًا (عشان ما يحصلش كاش قديم) ويستخدم الكاش للأيقونات فقط لو النت قطع.
const CACHE = "shhr-static-v1";
const ASSETS = ["./icon-192.png", "./icon-512.png", "./manifest.webmanifest"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).catch(() => caches.match(r)));
});
