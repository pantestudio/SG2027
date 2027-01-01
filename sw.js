// Shows phone alerts and opens the right home when one is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => { let m = {}; try { m = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(m.title || "Home Hunt", { body: m.body || "There is an update on your list.", icon: "icon.png", tag: m.tag || "hh", data: { listing: m.listing || "" } })); });
self.addEventListener("notificationclick", e => { e.notification.close(); const id = (e.notification.data || {}).listing || "_updates";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(w => { const c = w.find(x => x.url.startsWith(self.registration.scope)); if (c) { c.postMessage({ open: id }); return c.focus(); } return self.clients.openWindow("./#go=" + encodeURIComponent(id)); })); });
