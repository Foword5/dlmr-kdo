// Service worker de l'appli (PWA). Écrit à la main, sans dépendance.
// - Pages : réseau d'abord, sinon la dernière version en cache, sinon offline.html.
// - Fichiers statiques (assets/ hachés, avatars, icônes) : cache d'abord.
// - Rien d'autre (API Supabase notamment) n'est mis en cache : les données
//   viennent toujours du serveur ; hors connexion, l'appli affiche un écran dédié.
// Changer VERSION force la réinstallation (ex. si offline.html change).
const VERSION = 'v1';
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
  const statics = await caches.open(STATIC);
  await Promise.all([...keep].map(async (url) => {
    if (!(await statics.match(url))) await statics.add(url).catch(() => {});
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
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(request);
        if (res.ok && (res.headers.get('content-type') ?? '').includes('text/html')) {
          event.waitUntil(cacheShell(res.clone()));
        }
        return res;
      } catch {
        return (await caches.match('/')) ?? (await caches.match('/offline.html'));
      }
    })());
    return;
  }

  if (/^\/(assets|avatars|icons)\//.test(url.pathname) || url.pathname === '/favicon.svg') {
    event.respondWith((async () => {
      const cached = await caches.match(request);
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
