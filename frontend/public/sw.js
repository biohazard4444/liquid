// LIQUID Service Worker — handles Push notifications and offline caching

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle push events
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    return;
  }

  const title = data.title || "LIQUID";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icons/liquid-pwa-1024.png",
    badge: "/icons/liquid-pwa-1024.png",
    data: { url: data.url || "/" },
    tag: data.tag,
    renotify: true,
    vibrate: [100, 50, 100],
  };

  const showNotification = self.registration.showNotification(title, options);
  const notifyOpenPages = self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((clients) => {
      for (const client of clients) {
        client.postMessage({ type: "LIQUID_PUSH_RECEIVED" });
      }
    });

  event.waitUntil(Promise.all([showNotification, notifyOpenPages]));
});

// Handle notification click
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        // Try to focus an existing window first
        for (const client of clients) {
          if ("focus" in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        // Otherwise open a new window
        return self.clients.openWindow(url);
      }),
  );
});
