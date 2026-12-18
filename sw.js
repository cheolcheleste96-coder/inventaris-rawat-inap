/* Service worker: aset statis cache-dulu + segarkan di latar; halaman jaringan-dulu dengan cadangan offline.
 * Panggilan API Google Apps Script TIDAK PERNAH di-cache di sini. Naikkan VERSI setiap rilis. */
var VERSI = 'inv-ri-1.1.1';
var ASET = ['./', 'index.html', 'manifest.json', 'css/style.css?v=1.1.1', 'img/ikon-192.png', 'img/ikon-512.png', 'img/apple-touch-icon.png'
  , 'js/ikon.js?v=1.1.1'
  , 'js/qr.js?v=1.1.1'
  , 'js/inti.js?v=1.1.1'
  , 'js/ui.js?v=1.1.1'
  , 'js/aksi.js?v=1.1.1'
  , 'js/hal-dash.js?v=1.1.1'
  , 'js/hal-inv.js?v=1.1.1'
  , 'js/hal-use.js?v=1.1.1'
  , 'js/hal-pinjam.js?v=1.1.1'
  , 'js/hal-rusak.js?v=1.1.1'
  , 'js/hal-kal.js?v=1.1.1'
  , 'js/hal-lap.js?v=1.1.1'
  , 'js/hal-set.js?v=1.1.1'
  , 'js/hal-alat.js?v=1.1.1'
  , 'js/masuk.js?v=1.1.1'
  , 'js/main.js?v=1.1.1'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;            // API GAS & font: langsung ke jaringan
  var jaringanDulu = req.mode === 'navigate' || /\/js\/config\.js$/.test(url.pathname);  // config.js selalu terbaru
  if (jaringanDulu) {
    e.respondWith(fetch(req).then(function (r) {
      if (r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req.mode === 'navigate' ? 'index.html' : req, salin); }); }
      return r;
    }).catch(function () { return caches.match(req.mode === 'navigate' ? 'index.html' : req); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (ada) {
    var segar = fetch(req).then(function (r) { if (r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); } return r; }).catch(function () { return ada; });
    return ada || segar;
  }));
});
