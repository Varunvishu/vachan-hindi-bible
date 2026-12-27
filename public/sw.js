const CACHE_NAME = 'vachan-shell-v3';
const API_CACHE = 'vachan-api-v1';
const FONTS_CACHE = 'vachan-fonts-v1';
const OFFLINE_CACHE = 'vachan-offline-v1';

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

const KEEP_CACHES = [CACHE_NAME, API_CACHE, FONTS_CACHE, OFFLINE_CACHE];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP_CACHES.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Google Fonts CSS — Stale-While-Revalidate so offline reading keeps Noto Serif/Sans Devanagari!
  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
    return;
  }

  // 2. Google Fonts binary files (.woff2) — Cache-First (immutable)
  if (url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 3. Pre-bundled offline Bible JSON — Cache-First (never re-downloaded unnecessarily on code updates!)
  if (url.origin === self.location.origin && url.pathname.startsWith('/offline/')) {
    event.respondWith(
      caches.open(OFFLINE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 4. Cache-first for immutable HelloAO Bible JSON chapter/book requests (not complete.json which goes to IDB)
  if (url.hostname === 'bible.helloao.org' && !url.pathname.includes('complete')) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 5. Network-first with cache fallback for app shell & hashed assets so every deployment auto-updates inside the APK!
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request, { cache: request.mode === 'navigate' ? 'no-cache' : 'default' })
        .then((response) => {
          if (response.ok && request.destination !== 'audio') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((res) => res || caches.match('/index.html')))
    );
  }
});
