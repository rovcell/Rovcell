// Service Worker Rovcell Smartphone — Notifikasi Status Service & Web Push Ready
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "Rovcell Smartphone",
    body: "Status service HP Anda telah diperbarui.",
    nota: "",
    url: "./"
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "https://rovcell.com/icon-192.png",
      badge: "https://rovcell.com/icon-192.png",
      tag: payload.nota ? `rovcell-status-${payload.nota}` : "rovcell-status",
      renotify: true,
      vibrate: [120, 60, 120],
      data: {
        nota: payload.nota || "",
        url: payload.url || "./"
      }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || "./";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          if (data.nota && "postMessage" in client) {
            client.postMessage({ type: "ROVCELL_OPEN_NOTA", nota: data.nota });
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});