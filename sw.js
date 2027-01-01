const CACHE='vinylotheque-v25.65-association-diagnostic-vg';
const FILES=[
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './logo-header.png',
  './discogs-vault.js',
  './discogs-web.js',
  './ref-barcode.js',
  './scan-camera.js',
  './web-layout.css'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('vinylotheque-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  if (!new URL(event.request.url).pathname.endsWith('/firebase-config.json') && event.request.method === 'GET' && new URL(event.request.url).origin === location.origin) {
    event.respondWith(
      caches.open(CACHE).then(cache => cache.match(event.request)).then(cached => cached || fetch(event.request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(async () => {if(event.request.mode==='navigate') return (await caches.open(CACHE)).match('./index.html');return Response.error();}))
    );
  }
});

self.addEventListener('message', event => { if(event.data?.type==='SKIP_WAITING') event.waitUntil(self.skipWaiting()); });
