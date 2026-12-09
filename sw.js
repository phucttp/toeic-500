"use strict";

const scope = new URL(self.registration.scope);
const cachePrefix = `toeic500-shell:${scope.pathname}:`;
// Bump the version for changes to the app shell. Updated reading packs refresh separately.
const cacheName = `${cachePrefix}v5`;
const shell = new Set([
  "index.html",
  "style.css",
  "plan.js",
  "vocab-expansion.js",
  "vocab-data.js",
  "vocab.js",
  "reading-ai.js",
  "reading-pack.js",
  "app.js",
  "install.js",
  "manifest.webmanifest",
  "icons/app-192.png",
  "icons/app-512.png",
].map(path => new URL(path, scope).href));
const entry = new URL("index.html", scope).href;
const readingPack = new URL("reading-pack.js", scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...shell].map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function refreshReadingPack(cache, request) {
  try {
    const response = await fetch(new Request(request, {
      cache: "no-cache",
      signal: AbortSignal.timeout(3500),
    }));
    if (response.ok) {
      await cache.put(readingPack, response.clone()).catch(() => {});
      return response;
    }
  } catch {
    // The previously downloaded pack is still available offline.
  }
  return (await cache.match(readingPack)) || Response.error();
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin) return;
  url.search = "";
  url.hash = "";

  const isEntry = event.request.mode === "navigate" && (url.href === scope.href || url.href === entry);
  const asset = isEntry ? entry : url.href;
  if (!shell.has(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (asset === readingPack) return refreshReadingPack(cache, event.request);
    return (await cache.match(asset)) || fetch(event.request);
  })());
});
