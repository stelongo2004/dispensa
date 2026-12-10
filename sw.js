// Service worker facoltativo per Dispensa: rende l'app apribile anche senza rete.
// Mettilo nella stessa cartella di index.html.
const CACHE = "dispensa-v1";
const CORE = ["./", "./index.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Open Food Facts: sempre dalla rete
  if (url.hostname.endsWith("openfoodfacts.org")) return;
  // Pagina: prima la rete (così ricevi gli aggiornamenti), poi la cache
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // Librerie, font, dati OCR: prima la cache, poi la rete
  if (/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|tessdata|projectnaptha/.test(url.href)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
      return r;
    })));
  }
});
