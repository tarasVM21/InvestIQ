const prefix = 'investiq-app-';
const cacheName = prefix + "bfc621aa25df0e";
const files = ["./","./index.html","./app.webmanifest","./icon192.png","./icon512.png","./assets/favicon-CGRZtT3e.svg","./assets/firebase-IkVndByI.js","./assets/index-C6xHUsg2.js","./assets/roboto-cyrillic-wght-normal-B1A98v68.woff2","./assets/roboto-latin-wght-normal-DPj_VGTy.woff2","./assets/site-BoQYwsri.css","./assets/site-wwewtgWK.js"];
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const path = req.url.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (req.mode === 'navigate' && (!path || path === 'index.html')) {
    event.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(cacheName);
        return (
          (await cache.match(new URL('index.html', self.registration.scope).href, {
            ignoreVary: true,
          })) || Response.error()
        );
      }),
    );
    return;
  }
  if (!/^(assets\/|reader\/|icon(192|512)\.png$|app\.webmanifest$|report\.ttf$)/.test(path))
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const saved = await cache.match(req, { ignoreVary: true });
      if (saved) return saved;
      const res = await fetch(req);
      if (res.ok) await cache.put(req, res.clone());
      return res;
    })(),
  );
});
