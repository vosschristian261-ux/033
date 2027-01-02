// Offline-Speicher der App (nur Programm-Dateien; PDF und Sheets liegen separat auf dem Gerät).
// Immer zuerst aus dem Speicher starten (schnell, offline), im Hintergrund die neue Fassung holen: Neue Fassung wird beim Installieren frisch geladen; die App zeigt dann „Neue Version bereit“.
const CACHE = "kompendium-app-v56";
const KEEP = "lk-keep";
const FILES = ["./", "index.html", "pdf.min.js", "pdf.worker.min.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "lexend-600.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting())); });
// Einmalige Übernahme: Die Sheets aus der alten Fassung (0.41 und früher) werden in einen eigenen Speicher kopiert, damit die App sie lokal übernehmen kann, bevor die alten Dateien gelöscht werden.
async function keepOldSheets() {
  try {
    const ks = await caches.keys(); if (ks.includes(KEEP)) return;
    const url = new URL("sheets.js", self.registration.scope).href;
    for (const k of ks) { if (k === CACHE) continue; const c = await caches.open(k); const r = await c.match(url); if (r) { await (await caches.open(KEEP)).put(url, r.clone()); return } }
  } catch (_) {}
}
self.addEventListener("activate", e => { e.waitUntil(keepOldSheets().then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request, {cache: "no-cache"}).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || c.match("index.html");
  }));
});
