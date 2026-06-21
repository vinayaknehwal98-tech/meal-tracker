self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  if (!e.data) return;
  const data = e.data.json();
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || "bulkmate",
      // Each tag is unique per-minute so the OS treats it as a new notification
      renotify: true,
      // Keep on screen until user explicitly dismisses (alarm behaviour)
      requireInteraction: true,
      // Vibrate: long-short-long repeated pattern (alarm feel)
      vibrate: [500, 200, 500, 200, 500, 200, 500],
      actions: [
        { action: "done", title: "Mark Done" },
        { action: "dismiss", title: "Dismiss" },
      ],
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  if (e.action === "done" || e.action === "" || !e.action) {
    // Open / focus the app so the user can mark the meal done
    e.waitUntil(
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clients) => {
          if (clients.length > 0) return clients[0].focus();
          return self.clients.openWindow("/");
        })
    );
  }
  // "dismiss" action just closes (already done above)
});
