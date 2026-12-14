/* 디지털 연습장 오프라인 지원
 * 처음 열 때 모든 파일을 기기에 담아 두고, 인터넷이 되면 늘 새 파일을 받아 온다(새 내용이 바로 보이게).
 * 인터넷이 안 되면 담아 둔 파일로 연다. FILES 는 node tools/build-guides.js 가 자동으로 맞추고, VERSION 은 올릴 때마다 손으로 바꾼다.
 */
const VERSION = 'dp-2026-12-14b';
// files:start (tools/build-guides.js 가 만듦)
const FILES = [
  './', '404.html', 'brochure.html', 'certificate.html',
  'curriculum.html', 'index.html', 'intro.html', 'practice.html',
  'print.html', 'quote.html', 'teacher.html', 'terms.html',
  'manifest.webmanifest', 'audio/lines.csv', 'css/common.css', 'css/design-settings.css',
  'css/guide.css', 'js/engine.js', 'js/qr.js', 'js/site-config.js',
  'js/practices/atm.js', 'js/practices/cafe-b.js', 'js/practices/cafe.js', 'js/practices/cinema.js',
  'js/practices/civil.js', 'js/practices/delivery.js', 'js/practices/fastfood-b.js', 'js/practices/fastfood.js',
  'js/practices/hospay.js', 'js/practices/hospital.js', 'js/practices/mart.js', 'js/practices/smishing.js',
  'js/practices/subway.js', 'js/practices/train-b.js', 'js/practices/train.js', 'guide/atm.html',
  'guide/cafe.html', 'guide/cinema.html', 'guide/civil.html', 'guide/delivery.html',
  'guide/fastfood.html', 'guide/hospay.html', 'guide/hospital.html', 'guide/mart.html',
  'guide/smishing.html', 'guide/subway.html', 'guide/train.html', 'img/icon-192.png',
  'img/icon.svg', 'img/og.png',
];
// files:end

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    // 인터넷이 되면 늘 서버에 새 파일이 있는지 물어본다(바뀐 게 없으면 저장된 것을 그대로 씀)
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      // practice.html?id=cafe 처럼 뒤에 붙은 것은 무시하고 찾는다
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match('index.html');
      });
    })
  );
});
