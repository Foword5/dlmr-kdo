// Rappels « pense à mettre ta liste à jour », un mois avant :
// - Noël (le 25 novembre) : tout le monde ;
// - l'anniversaire de chacun : la personne concernée.
// Appelée une fois par jour par le workflow GitHub .github/workflows/reminders.yml,
// avec l'en-tête x-cron-secret (secret CRON_SECRET de la fonction).
//
// Corps facultatif (POST, JSON) : { date: "AAAA-MM-JJ" } pour simuler un autre jour (tests).
import { adminClient, CORS, reply, sendToPeople } from '../_shared/push.ts';

/** Date du jour à Paris, au format AAAA-MM-JJ. */
function todayInParis(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
}

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Jour du rappel (un mois avant) pour un anniversaire « MM-JJ » l'année donnée, au format MM-JJ. */
function reminderDay(year: number, month: number, day: number): string {
  // 29 février une année non bissextile : on fête le 28.
  const d = Math.min(day, daysIn(year, month));
  const rMonth = month === 1 ? 12 : month - 1;
  const rYear = month === 1 ? year - 1 : year;
  const rDay = Math.min(d, daysIn(rYear, rMonth));
  return `${String(rMonth).padStart(2, '0')}-${String(rDay).padStart(2, '0')}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { code: 'method_not_allowed' });
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return reply(401, { code: 'forbidden' });

  let today = todayInParis();
  try {
    const body = await req.json();
    if (typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) today = body.date;
  } catch { /* pas de corps : aujourd'hui */ }
  const [year, month, day] = today.split('-').map(Number);
  const mmdd = today.slice(5);

  const admin = adminClient();
  // Seules les fiches rattachées à un compte peuvent avoir des appareils abonnés.
  const { data: people, error } = await admin
    .from('person').select('id, display_name, birthday').not('user_id', 'is', null);
  if (error) return reply(500, { code: 'lookup_failed', message: error.message });

  let christmas = 0;
  if (mmdd === '11-25') {
    christmas = await sendToPeople(admin, people.map((p) => p.id), {
      title: 'Noël dans un mois 🎄',
      body: 'Pense à mettre ta liste à jour pour aider ta famille à te gâter.',
      url: '/',
    });
  }

  const birthdays: string[] = [];
  for (const p of people) {
    if (!p.birthday) continue;
    const [, bm, bd] = String(p.birthday).split('-').map(Number);
    // Anniversaire de janvier : le rappel tombe en décembre de l'année d'avant.
    const bYear = bm === 1 && month === 12 ? year + 1 : year;
    if (reminderDay(bYear, bm, bd) !== mmdd) continue;
    birthdays.push(p.display_name);
    await sendToPeople(admin, [p.id], {
      title: 'Ton anniversaire approche 🎂',
      body: 'Plus qu’un mois : pense à mettre ta liste à jour.',
      url: '/',
    });
  }

  console.log('reminders', today, { christmas, birthdays });
  return reply(200, { ok: true, date: today, christmas, birthdays: birthdays.length });
});
