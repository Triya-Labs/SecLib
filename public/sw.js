// scripts/finalize-build.mjs fills in both placeholders in dist/sw.js.
const CACHE_PREFIX = "seclib-";
const CACHE_NAME = `${CACHE_PREFIX}__BUILD_ID__`;
const PRECACHE = "__PRECACHE__";

self.addEventListener("install", (event) => {
  // Everything must be stored before this version counts as installed. A new
  // version then waits until the user accepts the update or closes the app.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new Request(path, { cache: "reload" })))),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function fromCache(path) {
  const cache = await caches.open(CACHE_NAME);
  return cache.match(path, { ignoreVary: true });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        if (url.pathname === "/" || url.pathname === "/index.html") {
          return (await fromCache("/")) ?? fetch(request);
        }
        try {
          return await fetch(request);
        } catch (error) {
          const shell = await fromCache("/");
          if (shell) return shell;
          throw error;
        }
      })(),
    );
    return;
  }

  if (PRECACHE.includes(url.pathname)) {
    event.respondWith(fromCache(url.pathname).then((cached) => cached ?? fetch(request)));
  }
});
