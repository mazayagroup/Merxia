// PantauKerja service worker.
// Aturan keselamatan:
//  1. Hanya menyimpan CANGKANG aplikasi (halaman, config, ikon). Tidak ada data kerja.
//  2. Tidak pernah menyentuh permintaan ke server lain (Apps Script, Google Sign-In) atau selain GET.
//  3. Versi baru tidak dipakai sebelum pengguna menekan "Muat ulang".
const VERSI = 'pantaukerja-r5-2';
const CANGKANG = ['./', 'index.html', 'config.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSI).then(function (c) {
      return Promise.all(CANGKANG.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.t === 'LEWATI') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.slice(-3) === '.gs') return;
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') { var salinan = res.clone(); caches.open(VERSI).then(function (c) { c.put(req, salinan); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined) || Response.error();
      });
    })
  );
});
