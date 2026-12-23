// Notifications push (Web Push) : abonnement de cet appareil, désabonnement,
// et déclenchement de l'alerte « cadeau réservé modifié / retiré ».
// L'envoi lui-même se fait dans les Edge Functions (voir supabase/functions/).
import { supabase } from './supabase';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type PushState =
  | 'unsupported' // navigateur sans Web Push, ou appli non configurée
  | 'install' // iPhone/iPad : il faut d'abord ajouter l'appli à l'écran d'accueil
  | 'denied' // refusé dans les réglages du téléphone / navigateur
  | 'off'
  | 'on';

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;

async function registration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) return undefined;
  return navigator.serviceWorker.getRegistration();
}

export async function pushState(): Promise<PushState> {
  if (!('PushManager' in window) || !('Notification' in window)) {
    return isIos() && !isStandalone() ? 'install' : 'unsupported';
  }
  if (!VAPID_PUBLIC_KEY) return 'unsupported';
  const reg = await registration();
  if (!reg) return 'unsupported'; // service worker absent (ex. npm run dev)
  if (Notification.permission === 'denied') return 'denied';
  const sub = await reg.pushManager.getSubscription();
  return sub && Notification.permission === 'granted' ? 'on' : 'off';
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Demande l'autorisation puis abonne cet appareil. Doit partir d'un clic. */
export async function enablePush(): Promise<PushState> {
  const reg = await registration();
  if (!reg || !VAPID_PUBLIC_KEY) return 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
  const json = sub.toJSON();
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: sub.endpoint,
    p_p256dh: json.keys?.p256dh ?? '',
    p_auth: json.keys?.auth ?? '',
  });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
  return 'on';
}

/** Désabonne cet appareil (et l'oublie côté base). */
export async function disablePush(): Promise<void> {
  const sub = await (await registration())?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.from('push_subscription').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

/**
 * Déconnexion : on désabonne d'abord cet appareil, sinon le compte suivant sur
 * le même téléphone recevrait les notifications du précédent.
 */
export async function signOut(): Promise<void> {
  await disablePush().catch(() => {});
  await supabase.auth.signOut();
}

/**
 * Après la modification ou le retrait d'un cadeau : prévient celui qui l'a
 * réservé, s'il y en a un (la fonction vérifie tout, sans rien renvoyer).
 */
export function notifyReservation(itemId: string): void {
  void supabase.functions.invoke('notify-reservation', { body: { item_id: itemId } }).catch(() => {});
}
