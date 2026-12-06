const VERSI = 'pantaukerja-v3';
const CANGKANG = ['./', 'index.html', 'config.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSI).then(function (cache) {
      return Promise.all(CANGKANG.map(function (url) {
        return cache.add(url).catch(function () { /* lewati jika gagal */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // Panggilan data ke Apps Script (POST) tidak pernah disentuh
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Halaman sendiri: ambil terbaru dulu, cadangan dari cache
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            const salinan = res.clone();
            caches.open(VERSI).then(function (c) { c.put(req, salinan); });
          }
          return res;
        })
        .catch(function () {
          return caches.match(req).then(function (hit) {
            return hit || caches.match('index.html') || caches.match('./');
          });
        })
    );
    return;
  }

  // Tailwind, font, dan layanan IP: pakai cache lebih dulu, perbarui di belakang
  if (url.hostname.indexOf('ipify.org') > -1) return;

  event.respondWith(
    caches.match(req).then(function (hit) {
      const dariJaringan = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) {
          const salinan = res.clone();
          caches.open(VERSI).then(function (c) { c.put(req, salinan); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || dariJaringan;
    })
  );
});
