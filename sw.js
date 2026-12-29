var PRE = 'coffer-predict-', CACHE = PRE + '21d35a21', FILES = ["./","./app.html","./floor.css","./floor.js","./words.js","./link.js","./app.css","./app.js","./mark.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable.png","./icon-180.png"];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf(PRE) === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url), base = self.registration.scope;
  if (r.method !== 'GET' || u.href.indexOf(base) !== 0) return;
  var name = r.mode === 'navigate' ? (/\/app\.html$/.test(u.pathname) ? './app.html' : './') : './' + u.href.slice(base.length).split(/[?#]/)[0];
  if (FILES.indexOf(name) < 0) return;
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(name).then(function (hit) { return hit || fetch(name, { cache: 'no-cache' }).then(function (x) { if (x.ok) c.put(name, x.clone()); return x; }); }); }));
});
