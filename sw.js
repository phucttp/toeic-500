"use strict";

const scope = new URL(self.registration.scope);
const cachePrefix = `toeic500-shell:${scope.pathname}:`;
// Bump the version when changing an app file in this list.
const cacheName = `${cachePrefix}v2`;
const shell = new Set([
  "index.html",
  "style.css",
  "plan.js",
  "vocab-data.js",
  "vocab.js",
  "reading-ai.js",
  "app.js",
  "install.js",
  "manifest.webmanifest",
  "icons/app-192.png",
  "icons/app-512.png",
].map(path => new URL(path, scope).href));
const entry = new URL("index.html", scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...shell].map(url => new Request(url, { cache: "reload" })));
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
    return (await cache.match(asset)) || fetch(event.request);
  })());
});
