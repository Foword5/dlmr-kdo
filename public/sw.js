// Service worker de l'appli (PWA). Écrit à la main, sans dépendance.
// - Pages : réseau d'abord, sinon la dernière version en cache, sinon offline.html.
// - Fichiers statiques (assets/ hachés, avatars, icônes) : cache d'abord.
// - Lectures Supabase (GET /rest/v1/…) : réseau d'abord, copie gardée pour la
//   consultation hors connexion (cache kdo-data, vidé par l'appli à la déconnexion).
//   Les écritures (POST, PATCH, DELETE) ne passent jamais par le cache.
// Changer VERSION force la réinstallation (ex. si offline.html change).
const VERSION = 'v3';
const DATA = 'kdo-data';

// Clé de cache : l'URL + l'en-tête Accept (un même filtre peut demander un objet ou une liste).
const dataKey = (request) => {
  const url = new URL(request.url);
  url.searchParams.set('kdo_accept', request.headers.get('accept') ?? '');
  return url.toString();
};
const SHELL = `kdo-shell-${VERSION}`;
const STATIC = 'kdo-static';
const SHELL_FILES = ['/offline.html', '/favicon.svg', '/icons/icon-192.png'];

const assetsIn = (html) => [...html.matchAll(/["'](\/assets\/[^"']+)["']/g)].map((m) => m[1]);

// Met en cache la page d'accueil et ses fichiers, puis retire les anciens fichiers hachés.
async function cacheShell(response) {
  const html = await response.clone().text();
  const shell = await caches.open(SHELL);
  await shell.put('/', response.clone());
  const keep = new Set(assetsIn(html));
  // Polices référencées par le CSS (chargées en différé, donc pas encore vues au 1er passage).
  for (const css of [...keep].filter((u) => u.endsWith('.css'))) {
    const text = await fetch(css).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    for (const m of text.matchAll(/url\((?:["']?)(\/assets\/[^)"']+\.woff2)/g)) keep.add(m[1]);
  }
  const statics = await caches.open(STATIC);
  await Promise.all([...keep].map(async (url) => {
    if (!(await statics.match(url, { ignoreVary: true }))) await statics.add(url).catch(() => {});
  }));
  for (const req of await statics.keys()) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/assets/') && !keep.has(path)) await statics.delete(req);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(SHELL_FILES);
    const res = await fetch('/', { cache: 'no-cache' });
    if (res.ok) await cacheShell(res);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('kdo-shell-') && key !== SHELL) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;

  if (url.pathname.startsWith('/rest/v1/')) {
    event.respondWith((async () => {
      const key = dataKey(request);
      try {
        const res = await fetch(request);
        if (res.ok) {
          const copy = res.clone();
          event.waitUntil(caches.open(DATA).then((c) => c.put(key, copy)));
        }
        return res;
      } catch (err) {
        const cached = await caches.match(key, { ignoreVary: true });
        if (cached) return cached;
        throw err;
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(request);
        if (res.ok && (res.headers.get('content-type') ?? '').includes('text/html')) {
          event.waitUntil(cacheShell(res.clone()));
        }
        return res;
      } catch {
        return (await caches.match('/', { ignoreVary: true })) ?? (await caches.match('/offline.html', { ignoreVary: true }));
      }
    })());
    return;
  }

  if (/^\/(assets|avatars|icons)\//.test(url.pathname) || url.pathname === '/favicon.svg') {
    event.respondWith((async () => {
      const cached = await caches.match(request, { ignoreVary: true });
      if (cached) return cached;
      const res = await fetch(request);
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(STATIC).then((c) => c.put(request, copy)));
      }
      return res;
    })());
  }
});

// Notifications push (envoyées par les Edge Functions) : { title, body, url }.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data?.text() };
  }
  event.waitUntil(self.registration.showNotification(data.title ?? 'Liste de cadeaux', {
    body: data.body ?? '',
    icon: '/icons/icon-192.png',
    data: { url: data.url ?? '/' },
  }));
});

// Clic sur la notification : on réutilise une fenêtre de l'appli si possible.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = windows.find((w) => new URL(w.url).origin === self.location.origin);
    if (win) {
      await win.focus();
      return win.navigate(url).catch(() => self.clients.openWindow(url));
    }
    return self.clients.openWindow(url);
  })());
});
