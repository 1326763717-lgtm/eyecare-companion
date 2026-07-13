const CACHE_PREFIX = "eyecare-companion-pwa-";
const CACHE_VERSION = "v4";
const APP_SHELL_CACHE = `${CACHE_PREFIX}${CACHE_VERSION}`;
const APP_SCOPE_URL = self.registration.scope;
const APP_SHELL_URL = new URL("./index.html", APP_SCOPE_URL).href;

const ESSENTIAL_ASSET_PATHS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./src/styles.css?v=issue12-vision-profile-numeric-display-fix-2-issue14-pwa-v2",
  "./src/app.js?v=issue12-vision-profile-input-fix-2-issue14-pwa-v2",
  "./src/localData.js",
  "./src/recoveryMethods.js",
  "./src/calendarExport.js",
  "./src/eyeUseMetrics.js",
  "./src/homeCompanion.js",
  "./src/pwaInstall.js",
  "./src/registerServiceWorker.js"
];

const OPTIONAL_VISUAL_ASSET_PATHS = [
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/mascots/mascot-complete.png",
  "./assets/mascots/mascot-growth.png",
  "./assets/mascots/mascot-recovery-guide.png",
  "./assets/mascots/mascot-tired.png"
];

const ESSENTIAL_ASSET_URLS = ESSENTIAL_ASSET_PATHS.map((path) => new URL(path, APP_SCOPE_URL).href);
const OPTIONAL_VISUAL_ASSET_URLS = OPTIONAL_VISUAL_ASSET_PATHS.map(
  (path) => new URL(path, APP_SCOPE_URL).href
);
const CORE_ASSET_URLS = [...ESSENTIAL_ASSET_URLS, ...OPTIONAL_VISUAL_ASSET_URLS];
const CORE_ASSET_URL_SET = new Set(CORE_ASSET_URLS);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then(async (cache) => {
        await cache.addAll(ESSENTIAL_ASSET_URLS);
        await Promise.allSettled(OPTIONAL_VISUAL_ASSET_URLS.map((url) => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName.startsWith(CACHE_PREFIX) && cacheName !== APP_SHELL_CACHE)
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function cacheSuccessfulResponse(cacheKey, response) {
  if (response?.ok && response.type !== "opaque") {
    const cache = await caches.open(APP_SHELL_CACHE);
    await cache.put(cacheKey, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response?.ok) {
      await cacheSuccessfulResponse(APP_SHELL_URL, response);
      return response;
    }
  } catch {
    // A cached app shell below keeps hash-routed pages available offline.
  }

  return (await caches.match(APP_SHELL_URL)) || (await caches.match(new URL("./", APP_SCOPE_URL).href));
}

async function cacheFirst(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  return cacheSuccessfulResponse(request, await fetch(request));
}

async function staleWhileRevalidate(request) {
  const cachedResponse = await caches.match(request);
  const update = fetch(request)
    .then((response) => cacheSuccessfulResponse(request, response))
    .catch(() => undefined);

  return cachedResponse || update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);
  if (
    !["http:", "https:"].includes(requestUrl.protocol) ||
    requestUrl.origin !== self.location.origin ||
    !requestUrl.href.startsWith(APP_SCOPE_URL)
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (CORE_ASSET_URL_SET.has(requestUrl.href)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
