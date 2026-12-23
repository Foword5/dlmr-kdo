// Outils communs aux fonctions de notification : client admin et envoi Web Push.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** Clé admin : les « secret keys » en priorité (l'ancienne service_role peut être désactivée). */
function serviceKey(): string {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const secret = keys.default ?? Object.values(keys)[0];
  return (typeof secret === 'string' && secret) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface PushMessage {
  title: string;
  body: string;
  /** Page à ouvrir au clic, ex. /cadeau/<id>. */
  url: string;
}

/**
 * Envoie une notification à tous les appareils des personnes données.
 * Les abonnements expirés (404/410) sont supprimés. Renvoie le nombre d'envois réussis.
 */
export async function sendToPeople(
  admin: SupabaseClient,
  personIds: string[],
  message: PushMessage,
): Promise<number> {
  if (!personIds.length) return 0;
  const { data: subs, error } = await admin
    .from('push_subscription').select('endpoint, p256dh, auth').in('person_id', personIds);
  if (error) throw error;

  const vapid = {
    subject: Deno.env.get('VAPID_SUBJECT') ?? 'mailto:contact@delamare.eu',
    publicKey: Deno.env.get('VAPID_PUBLIC_KEY')!,
    privateKey: Deno.env.get('VAPID_PRIVATE_KEY')!,
  };
  const payload = JSON.stringify(message);
  let sent = 0;

  for (const sub of subs ?? []) {
    // web-push prépare la requête chiffrée ; on l'envoie avec fetch (plus sûr sous Deno).
    const details = webpush.generateRequestDetails(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      payload,
      { vapidDetails: vapid, TTL: 60 * 60 * 24 * 3, urgency: 'normal' },
    );
    try {
      const res = await fetch(details.endpoint, {
        method: details.method,
        headers: details.headers as Record<string, string>,
        body: details.body,
      });
      if (res.status === 404 || res.status === 410) {
        await admin.from('push_subscription').delete().eq('endpoint', sub.endpoint);
      } else if (res.ok) {
        sent++;
      } else {
        console.error('push: refusé', res.status, await res.text());
      }
    } catch (err) {
      console.error('push: envoi impossible', err);
    }
  }
  return sent;
}
