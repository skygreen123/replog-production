const CACHE_NAME = "replog-v1-cache";
const ASSETS = ["./", "./index.html", "./style.css", "./app.js", "./tests.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});