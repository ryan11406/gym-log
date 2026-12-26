// Opens from the phone's copy, so it works with no signal. Change this number whenever any app file changes.
const CACHE = 'gym-log-28';
const FONTS = 'gym-log-fonts';
// The 3D bodies and machines, about 12 MB. Kept when the app updates. If anything in 3d/ changes, change this name here and in form3d.js.
const BODIES = 'gym-log-3d-1';
const FILES = ['./', 'index.html', 'style.css', 'exercises.js', 'form.js', 'form3d.js', 'data.js', 'workout.js', 'stats.js', 'timer.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gym-log-') && k !== CACHE && k !== FONTS && k !== BODIES).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && url.pathname.includes('/3d/')) {
    e.respondWith(caches.open(BODIES).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok && !url.pathname.endsWith('files.json')) await c.put(e.request, res.clone());
      return res;
    }));
  } else if (url.origin === location.origin) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') await c.put(e.request, res.clone());
      return res;
    }));
  }
});
