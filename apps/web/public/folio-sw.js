self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  event.waitUntil(self.registration.showNotification(payload.title || 'Folio', {
    body: payload.body || 'Open Folio to review.',
    icon: '/brand/folio-icon.png',
    badge: '/brand/folio-icon.png',
    tag: payload.tag || 'folio-attention',
    renotify: false,
    data: { url: payload.url || '/inbox?lane=needs_you' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/inbox?lane=needs_you', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      if ('focus' in client) {
        client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
