/* Table & Task: keep the app shell available offline. Data comes from the network; the app keeps its own copy for no-signal use. */
var CACHE = 'tent-table-v117';
var SHELL = ['./', './index.html', './qrcode.js', './data.js', './mail.js', './core.js', './forms.js', './ministry.js', './event.js', './extras.js', './actions.js', './app.js', './board.js', './jspdf.js', './supabase.js', './icon.svg', './fonts/great-vibes.woff2', './fonts/inter.woff2', './fonts/source-serif-4.woff2', './manifest.webmanifest'];
// Installing a new version fetches every file fresh (never from the browser's own cache), so the set always matches.
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/vendor/speech/') >= 0) return; // the speech model keeps its own copy
  if (e.request.headers.has('range')) return; // audio and video ask for pieces; let the network answer those
  // The copy on this device answers at once, so the app opens without waiting on the network. A fresh copy is fetched
  // behind it for next time. A new version replaces every file together when it installs (see above).
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (hit) {
      var fresh = fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(function (r) { if (r && r.ok && r.status === 200) c.put(e.request, r.clone()); return r; });
      if (hit) { e.waitUntil(fresh.catch(function () {})); return hit; }
      return fresh.catch(function () { return caches.match(e.request, { ignoreSearch: true }); });
    });
  }));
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
