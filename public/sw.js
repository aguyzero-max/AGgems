/**
 * AGgems shell service worker.
 *
 * Strategy
 * ────────
 *  • Navigations: network-first, falling back to the cached app shell when
 *    offline. This keeps HTML fresh after a deploy while still allowing an
 *    installed app to open without a connection.
 *  • /assets/* (content-hashed), icons, favicon, manifest and the emulator
 *    frame: cache-first, then store on first use. Hashed assets can never go
 *    stale; bump CACHE_VERSION whenever emulator-frame.html or sw.js changes.
 *  • Cross-origin requests (EmulatorJS CDN, Vercel Analytics) are never
 *    touched by this worker, and `?probe=` status checks bypass it so the
 *    status page measures the real network.
 *
 * Cross-origin isolation on static hosts
 * ──────────────────────────────────────
 *  PSP uses a threaded core, so the top-level page AND the player iframe need
 *  COOP: same-origin + COEP: require-corp. Vercel sends those headers itself.
 *  GitHub Pages cannot send custom headers, so this worker adds them to every
 *  same-origin response it serves. After a first visit the worker claims the
 *  page and main.tsx reloads once; from then on every navigation and the
 *  iframe come through this worker with the headers attached, and
 *  window.crossOriginIsolated (plus SharedArrayBuffer) becomes available.
 *  The EmulatorJS CDN sends CORS/CORP headers, so its scripts still load
 *  under COEP. Hosts that already send the headers (Vercel, local preview)
 *  see the same values, so there is no double effect.
 *
 * Every URL is built from the registration scope, so the same worker works at
 * the domain root (Vercel) and under a subfolder (GitHub Pages /AGgems/).
 *
 * Bump CACHE_VERSION on every production release.
 */
const CACHE_VERSION = 'aggems-shell-v11.0.0-duo';

// e.g. "/" at a domain root, "/AGgems/" on GitHub Pages project sites.
const BASE = new URL(self.registration.scope).pathname;
const at = (path = '') => `${BASE}${path}`;

const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

/**
 * Return a copy of a same-origin response with the isolation headers set.
 * Opaque, error and redirected responses are passed through untouched; the
 * body stream is reused, not cloned, so large JS/WASM responses cost no
 * extra memory.
 */
function withIsolation(response) {
  if (!response || response.type === 'opaque' || response.type === 'error' || response.redirected) {
    return response;
  }
  try {
    const headers = new Headers(response.headers);
    Object.keys(ISOLATION_HEADERS).forEach((name) => headers.set(name, ISOLATION_HEADERS[name]));
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    return response;
  }
}

const PRECACHE = [
  at(''),
  at('index.html'),
  at('manifest.webmanifest'),
  at('favicon.svg'),
  at('emulator-frame.html'),
  at('icons/icon-192.png'),
  at('icons/icon-512.png'),
  at('icons/apple-touch-icon.png'),
  at('audio/startup.mp3'),
  at('audio/startup.ogg'),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.all(
          PRECACHE.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => {
              /* One missing optional asset must not block installation. */
            }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // This worker only looks after its own scope (/ or /AGgems/).
  if (!url.pathname.startsWith(BASE)) return;

  // Status probes must reach the network untouched.
  if (url.searchParams.has('probe')) return;

  // App shell for page navigations.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Fresh network HTML replaces the cached shell (a 404.html fallback
          // from GitHub Pages contains the same app, so it is cached too).
          if (response.type === 'basic' && (response.ok || response.status === 404)) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(at('index.html'), copy)).catch(() => {});
          }
          return withIsolation(response);
        })
        .catch(async () => {
          const cached = (await caches.match(at('index.html'))) || (await caches.match(at('')));
          return cached
            ? withIsolation(cached)
            : new Response('AGgems is offline and has not been cached yet.', {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              });
        }),
    );
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith(at('assets/')) ||
    url.pathname.startsWith(at('icons/')) ||
    url.pathname.startsWith(at('audio/')) ||
    url.pathname.startsWith(at('splash/')) ||
    [at('favicon.svg'), at('manifest.webmanifest'), at('emulator-frame.html')].includes(url.pathname);

  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return withIsolation(cached);
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return withIsolation(response);
      });
    }),
  );
});
