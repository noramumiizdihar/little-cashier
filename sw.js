const cacheName = 'little-cashier-v1.0.0';
const files = ['./','./index.html','./styles.css','./app.js','./catalog.js','./engine.js','./text.js','./audio.js','./voice-index.js','./storage.js','./manifest.webmanifest','./assets/art.svg','./assets/market.webp','./assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/voice-ms.mp3','./assets/voice-en.mp3'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('little-cashier-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method!=='GET' || !event.request.url.startsWith(self.registration.scope)) return;
  if (event.request.mode==='navigate') {
    event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(event.request).then(response=>response ?? fetch(event.request)));
});
