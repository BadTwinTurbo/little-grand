// Keeps the whole app on the device so it opens without internet. build.sh fills in the version.
const CACHE = 'little-grand-0c00f9f756', FILES = ['./', 'manifest.webmanifest', 'fonts/rethink-sans.woff2', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('little-grand-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const want = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(want, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
