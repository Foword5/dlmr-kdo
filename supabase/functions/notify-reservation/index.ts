// Prévient celui qui a réservé un cadeau quand ce cadeau vient d'être modifié
// ou retiré (« je n'en veux plus »). Appelée par l'appli juste après
// l'enregistrement ; tout est revérifié ici à partir de la base.
//
// Ne renvoie jamais d'information sur la réservation à l'appelant (le
// propriétaire d'une liste ne doit pas savoir si son souhait est réservé).
//
// Corps attendu (POST, JSON) : { item_id }
import { adminClient, CORS, reply, sendToPeople } from '../_shared/push.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { code: 'method_not_allowed' });

  const admin = adminClient();
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return reply(401, { code: 'not_authenticated' });
  const { data: me } = await admin
    .from('person').select('id, display_name').eq('user_id', auth.user.id).maybeSingle();
  if (!me) return reply(403, { code: 'not_member' });

  let itemId = '';
  try {
    itemId = String((await req.json()).item_id ?? '');
  } catch {
    return reply(400, { code: 'bad_request' });
  }

  const { data: item } = await admin
    .from('item')
    .select('id, title, person_id, created_by, status, content_updated_at, reservation(reserved_by, acknowledged_at)')
    .eq('id', itemId)
    .maybeSingle();
  // Réponse identique dans tous les cas : rien à déduire côté appli.
  const done = () => reply(200, { ok: true });
  if (!item) return done();

  // Seul quelqu'un qui a le droit de modifier le cadeau peut déclencher l'alerte.
  const canEdit = item.created_by === me.id || (item.created_by === null && item.person_id !== me.id);
  if (!canEdit) return done();

  const reservation = Array.isArray(item.reservation) ? item.reservation[0] : item.reservation;
  if (!reservation || reservation.reserved_by === me.id) return done();

  const { data: owner } = await admin
    .from('person').select('display_name').eq('id', item.person_id).maybeSingle();
  const ownerName = owner?.display_name ?? 'Quelqu’un';
  const url = `/cadeau/${item.id}`;

  if (item.status === 'unwanted') {
    await sendToPeople(admin, [reservation.reserved_by], {
      title: `${ownerName} n'en veut plus`,
      body: `« ${item.title} », que tu as réservé, a été retiré de sa liste.`,
      url,
    });
  } else if (
    item.status === 'active' &&
    new Date(item.content_updated_at) > new Date(reservation.acknowledged_at)
  ) {
    await sendToPeople(admin, [reservation.reserved_by], {
      title: 'Cadeau modifié',
      body: `« ${item.title} » (liste de ${ownerName}), que tu as réservé, a été modifié.`,
      url,
    });
  }
  return done();
});
