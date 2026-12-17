/* حقيبة درجات المعلم - service worker
   بيحفظ ملفات التطبيق (index.html + manifest + الأيقونات) على الجهاز
   عشان البرنامج يفتح من غير إنترنت. لو حدّثت ملفات التطبيق بعدين،
   غيّر الرقم في CACHE_NAME (v1 => v2) عشان النسخة الجديدة تتنزّل. */
const CACHE_NAME = 'hqibat-darajat-v1';

const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

/* التثبيت: نزّل ملفات التطبيق الأساسية واحفظها */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* التنشيط: امسح أي كاش قديم من نسخة سابقة */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE_NAME) { return caches.delete(key); }
          return Promise.resolve(false);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* الجلب: الكاش الأول، والنت جاي كخطة تانية لو الملف مش محفوظ */
self.addEventListener('fetch', function (event) {
  const request = event.request;

  if (request.method !== 'GET') { return; }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(function (hit) {
        return hit || fetch(request);
      }).catch(function () {
        return caches.match('./');
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) { return hit; }
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
