const CACHE = 'runtimer-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
            )
            .then(() => self.clients.claim()),
    );
});

/**
 * Safely store a response in the cache.
 * Skips responses that can't be cached (Vary: *, non-ok, opaque redirects).
 */
function tryCache(req, res) {
    if (!res || !res.ok) return;
    // Responses with Vary: * cannot be cached reliably
    const vary = res.headers.get('Vary') || '';
    if (vary.includes('*')) return;
    caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
}

self.addEventListener('fetch', (e) => {
    const req = e.request;

    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Cache-first for versioned Vite build assets (filenames include content hash)
    if (url.pathname.startsWith('/build/')) {
        e.respondWith(
            caches.match(req).then(
                (hit) =>
                    hit ??
                    fetch(req).then((res) => {
                        tryCache(req, res);
                        return res;
                    }),
            ),
        );
        return;
    }

    // Network-first for all other same-origin requests (pages, API, fonts)
    e.respondWith(
        fetch(req)
            .then((res) => {
                tryCache(req, res);
                return res;
            })
            .catch(() => caches.match(req)),
    );
});
