// Inviter quelqu'un par e-mail : crée (ou reprend) sa fiche `person`, envoie
// l'e-mail d'invitation Supabase et rattache le nouveau compte à la fiche.
//
// Tourne sur Supabase (Edge Function) : la clé admin y est fournie
// automatiquement par Supabase, elle n'apparaît jamais dans le front ni le dépôt.
//
// Corps attendu (POST, JSON) :
//   { email, redirect_to, display_name, avatar? }  → nouvelle personne
//   { email, redirect_to, person_id }              → fiche existante sans compte
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVATAR_RE = /^[a-z0-9_-]+\.(png|jpg|webp|svg)$/;

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/**
 * Clé admin : les nouvelles « secret keys » Supabase en priorité. L'ancienne
 * clé service_role reste fournie même quand elle est désactivée dans le projet
 * (API Keys › Legacy) : la prendre en premier ferait échouer toutes les requêtes.
 */
function serviceKey(): string {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const secret = keys.default ?? Object.values(keys)[0];
  return (typeof secret === 'string' && secret) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { code: 'method_not_allowed' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Seul un membre connecté et rattaché à une fiche peut inviter.
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return reply(401, { code: 'not_authenticated' });
  const { data: inviter, error: inviterError } = await admin
    .from('person').select('id').eq('user_id', auth.user.id).maybeSingle();
  if (inviterError) {
    // Ne pas confondre une erreur de lecture (clé, droits…) avec « pas membre ».
    console.error('invite: lecture de la fiche impossible', inviterError);
    return reply(500, { code: 'lookup_failed', message: inviterError.message });
  }
  if (!inviter) return reply(403, { code: 'not_member' });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { code: 'bad_request' });
  }
  const email = String(body.email ?? '').trim().toLowerCase();
  const redirectTo = typeof body.redirect_to === 'string' ? body.redirect_to : undefined;
  if (!EMAIL_RE.test(email)) return reply(400, { code: 'invalid_email' });

  // 1. La fiche : existante (sans compte) ou nouvelle.
  let personId: string;
  let displayName: string;
  let created = false;
  if (typeof body.person_id === 'string') {
    const { data: p } = await admin.from('person').select('id, display_name, user_id').eq('id', body.person_id).maybeSingle();
    if (!p) return reply(404, { code: 'person_not_found' });
    if (p.user_id) return reply(409, { code: 'already_linked' });
    personId = p.id;
    displayName = p.display_name;
  } else {
    displayName = String(body.display_name ?? '').trim();
    const avatar = typeof body.avatar === 'string' ? body.avatar : null;
    if (!displayName) return reply(400, { code: 'invalid_name' });
    if (avatar && !AVATAR_RE.test(avatar)) return reply(400, { code: 'invalid_avatar' });
    const { data: p, error } = await admin.from('person').insert({ display_name: displayName, avatar }).select('id').single();
    if (error) return reply(500, { code: 'insert_failed', message: error.message });
    personId = p.id;
    created = true;
  }

  // 2. L'invitation (crée le compte et envoie l'e-mail).
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { display_name: displayName },
  });
  if (inviteError || !invited?.user) {
    if (created) await admin.from('person').delete().eq('id', personId);
    const exists = inviteError?.code === 'email_exists' || inviteError?.status === 422;
    return reply(exists ? 409 : 500, {
      code: exists ? 'email_exists' : (inviteError?.code ?? 'invite_failed'),
      message: inviteError?.message,
    });
  }

  // 3. Rattachement : le nouveau compte arrive directement sur sa liste.
  const { error: linkError } = await admin.from('person').update({ user_id: invited.user.id }).eq('id', personId);
  if (linkError) return reply(500, { code: 'link_failed', message: linkError.message });

  return reply(200, { person_id: personId });
});
