// Only this itinerary is cached. Never cache map tiles or other trips.
const root = new URL(self.registration.scope);
const prefix = 'hawaii-feb27-' + root.pathname + '-';
const version = '08ce3a176eaa';
const key = prefix + version;
self.addEventListener('install', e => e.waitUntil((async () => {
  const doc = await fetch(new URL('index.html', root), { cache:'reload' });
  if (!doc.ok || !(await doc.clone().text()).includes('name="hawaii-build" content="' + version + '"')) {
    throw Error('Page and service worker versions differ');
  }
  await (await caches.open(key)).put(root.href, doc);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k => k.startsWith(prefix) && k !== key).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.mode !== 'navigate' || req.method !== 'GET' || url.origin !== root.origin ||
      ![root.pathname,root.pathname + 'index.html'].includes(url.pathname)) return;
  e.respondWith((async () => {
    const saved = await (await caches.open(key)).match(root.href);
    const fresh = fetch(req, {cache:'no-cache'}).then(res => {
      if (!res.ok) throw Error('No document');
      return res;
    });
    if (!saved) return fresh;
    return Promise.race([fresh.catch(() => saved), new Promise(resolve => setTimeout(() => resolve(saved), 2200))]);
  })());
});
