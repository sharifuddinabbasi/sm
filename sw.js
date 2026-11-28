const CACHE = "swb-messages-v4";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon.png", "./icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
// Network first (so updates arrive), cache as the offline fallback. Firebase/Apps Script calls are never cached.
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
});

self.addEventListener("push", e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) {}
  const title = data.notification?.title || data.data?.senderName || "Sindhi Messenger";
  const body = data.notification?.body || data.data?.messageText || "New message";
  e.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag: data.data?.callId || "sindhi-msg",
    renotify: true
  }).then(() => clients.matchAll({ type: "window", includeUncontrolled: true }))
    .then(list => list.forEach(c => c.postMessage({ type: "push-shown" }))));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ("focus" in c) return c.focus();
    }
    if (clients.openWindow) return clients.openWindow("./");
  }));
});
