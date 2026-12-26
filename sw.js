const CACHE_NAME = 'rovcell-pwa-v2';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.min.css',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            // Pre-cache satu per satu agar instalasi tetap berhasil walau ada file yang tidak tersedia
            return Promise.allSettled(
                ASSETS_TO_CACHE.map((url) =>
                    cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
                )
            );
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Lewati request lintas domain (Firebase, Google Fonts, Tailwind CDN, dll.)
    if (url.origin !== self.location.origin) return;

    // Jangan cache halaman admin atau file service worker sendiri
    if (url.pathname.endsWith('/admin.html') || url.pathname.endsWith('/sw.js')) {
        return;
    }

    // Navigasi HTML (index.html / "/"): Network-First agar pembaruan langsung masuk, fallback cache saat offline
    if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.status === 200 && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
        );
        return;
    }

    // Aset statis lokal (CSS, manifest, ikon, gambar): Stale-While-Revalidate
    event.respondWith(
        caches.match(req).then((cached) => {
            const networkFetch = fetch(req)
                .then((res) => {
                    if (res && res.status === 200 && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => cached);
            return cached || networkFetch;
        })
    );
});