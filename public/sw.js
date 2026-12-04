/* Luminol Panel PWA Service Worker — Safe Network Pass-Through */
self.addEventListener('install', function () {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
    // Pass all requests directly to the network so dynamic CSRF, API, Auth, and Wings streams are never cached stale.
    if (event.request.method !== 'GET') return;
    return;
});
