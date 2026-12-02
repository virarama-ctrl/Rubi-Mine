/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCqGuyIS9XKMpLw6N05VVCwm5ylI4e9XKQ',
  authDomain: 'possible-coral-nkx2q.firebaseapp.com',
  projectId: 'possible-coral-nkx2q',
  storageBucket: 'possible-coral-nkx2q.firebasestorage.app',
  messagingSenderId: '189086927087',
  appId: '1:189086927087:web:809d1943cbe9929040b31a',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || payload?.data?.title || 'RUBI MINE';
  const body = payload?.notification?.body || payload?.data?.body || 'DIG. MATCH. WIN.';
  const image = payload?.notification?.image || payload?.data?.imageUrl || undefined;
  const destinationUrl = payload?.data?.destinationUrl || '/?screen=inbox';

  self.registration.showNotification(title, {
    body,
    icon: '/favicon.ico',
    image,
    tag: payload?.data?.campaignId || 'rubi-mine-alert',
    data: {
      destinationUrl,
      campaignId: payload?.data?.campaignId || null,
    },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.destinationUrl || '/';
  const campaignId = event.notification?.data?.campaignId;

  const resolvedUrl = targetUrl.startsWith('http')
    ? targetUrl
    : targetUrl.startsWith('/')
    ? `${self.location.origin}${targetUrl}`
    : `${self.location.origin}/?screen=inbox${campaignId ? `&campaign=${encodeURIComponent(campaignId)}` : ''}`;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'RUBI_MINE_NOTIFICATION_OPEN',
            destinationUrl: targetUrl,
            campaignId,
          });
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(resolvedUrl);
      }
    })
  );
});
