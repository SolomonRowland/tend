/* Table & Task: keep the app shell available offline. Data comes from the network; the app keeps its own copy for no-signal use. */
var CACHE = 'tent-table-v108';
var SHELL = ['./', './index.html', './qrcode.js', './data.js', './mail.js', './core.js', './forms.js', './ministry.js', './event.js', './extras.js', './actions.js', './app.js', './board.js', './jspdf.js', './supabase.js', './icon.svg', './fonts/great-vibes.woff2', './manifest.webmanifest'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/vendor/speech/') >= 0) return; // the speech model keeps its own copy
  // network first, so updates show up right away; fall back to the cache offline
  e.respondWith(fetch(e.request).then(function (r) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
// phone notifications: the ed-notify function sends {title, body, tag, url}
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Table & Task', { body: d.body || '', tag: d.tag || undefined, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    var w = ws.find(function (x) { return x.url.indexOf(self.registration.scope) === 0; });
    if (w) return w.focus().catch(function () { return self.clients.openWindow(url); });
    return self.clients.openWindow(url);
  }));
});
