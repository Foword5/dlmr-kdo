import { avatarUrl } from './avatars';
import { activeItemsQuery, commentsQuery, itemQuery, listQuery, myReservationsQuery, peopleQuery } from './queries';

// Consultation hors connexion : le service worker garde une copie de chaque
// lecture Supabase (cache « kdo-data »). Ici, on lit tout une fois en avance,
// pour que toutes les listes soient consultables, pas seulement celles déjà ouvertes.

export const DATA_CACHE = 'kdo-data';
const MIN_INTERVAL = 5 * 60 * 1000;
let lastRun = 0;
let running = false;

// Première visite : le service worker ne contrôle la page qu'une fois activé.
function swControlling(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return Promise.resolve(false);
  if (navigator.serviceWorker.controller) return Promise.resolve(true);
  return new Promise((resolve) => {
    const done = () => resolve(!!navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
    setTimeout(done, 15000);
  });
}

export async function prefetchAll(meId: string) {
  if (running || !navigator.onLine || Date.now() - lastRun < MIN_INTERVAL) return;
  running = true;
  try {
    if (!(await swControlling())) return;
    const [{ data: people }] = await Promise.all([peopleQuery(), activeItemsQuery(), myReservationsQuery(meId)]);
    // Images des personnes : passent par le service worker, qui les garde.
    const avatars = [...new Set((people ?? []).map((p) => p.avatar).filter((a): a is string => !!a))];
    await Promise.all(avatars.map((a) => fetch(avatarUrl(a)).catch(() => undefined)));
    const lists = await Promise.all((people ?? []).map((p) => listQuery(p.id)));
    const itemIds = lists.flatMap(({ data }) => (data ?? []).map((i: { id: string }) => i.id));
    // Par petits paquets, pour ne pas saturer le réseau.
    for (let i = 0; i < itemIds.length; i += 6) {
      await Promise.all(itemIds.slice(i, i + 6).flatMap((id) => [itemQuery(id), commentsQuery(id)]));
    }
    lastRun = Date.now();
  } finally {
    running = false;
  }
}

/** À la déconnexion : la copie contient les réservations de ce compte. */
export async function clearOfflineData() {
  lastRun = 0;
  if ('caches' in window) await caches.delete(DATA_CACHE);
}
