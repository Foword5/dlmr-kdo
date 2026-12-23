import type { Item, Priority, Reservation } from './types';

// Niveau d'envie, affiché en cœurs (3 = « J'en rêve »). En base : priority 1..3.
export const PRIORITIES: Record<Priority, { label: string; hearts: 1 | 2 | 3 }> = {
  1: { label: "J'en rêve", hearts: 3 },
  2: { label: "J'aimerais bien", hearts: 2 },
  3: { label: "Si vous êtes à court d'idées", hearts: 1 },
};

export const heartsToPriority = (hearts: number): Priority => (4 - hearts) as Priority;

export type ReservationAlert = 'modified' | 'unwanted' | null;

/**
 * Pastille pour celui qui a réservé :
 * - « modifié » si le contenu a changé depuis la dernière validation ;
 * - « n'en veut plus » si le cadeau a été retiré, tant qu'iel n'a pas choisi
 *   de garder sa réservation (« Je le garde » valide la réservation).
 */
export function reservationAlert(item: Item, r: Reservation): ReservationAlert {
  const ack = Date.parse(r.acknowledged_at);
  if (item.status === 'unwanted') {
    return item.removed_at && Date.parse(item.removed_at) > ack ? 'unwanted' : null;
  }
  if (item.status === 'active' && Date.parse(item.content_updated_at) > ack) return 'modified';
  return null;
}

export function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** Ajoute https:// si l'utilisateur a oublié le protocole. */
export function normalizeUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

export function isValidUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Regroupe par catégorie, les cadeaux sans catégorie en dernier. */
export function groupByCategory<T extends Item>(items: T[]): [string | null, T[]][] {
  const sorted = [...items].sort(
    (a, b) => (a.priority ?? 9) - (b.priority ?? 9) || a.created_at.localeCompare(b.created_at),
  );
  const groups = new Map<string | null, T[]>();
  for (const it of sorted) {
    const key = it.category?.trim() || null;
    groups.set(key, [...(groups.get(key) ?? []), it]);
  }
  return [...groups.entries()].sort(([a], [b]) =>
    a === null ? 1 : b === null ? -1 : a.localeCompare(b, 'fr'),
  );
}

/** Regroupe par niveau d'envie (3 cœurs d'abord), envie non précisée en dernier ; catégorie puis date dans chaque groupe. */
export function groupByPriority<T extends Item>(items: T[]): [Priority | null, T[]][] {
  const sorted = [...items].sort(
    (a, b) =>
      (a.category ?? '\uffff').localeCompare(b.category ?? '\uffff', 'fr') || a.created_at.localeCompare(b.created_at),
  );
  const groups = new Map<Priority | null, T[]>();
  for (const it of sorted) groups.set(it.priority, [...(groups.get(it.priority) ?? []), it]);
  return [...groups.entries()].sort(([a], [b]) => (a ?? 9) - (b ?? 9));
}

// Erreurs Supabase Auth (codes stables) traduites pour l'interface.
const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  same_password: "C'est déjà ton mot de passe actuel : choisis-en un autre.",
  weak_password: 'Mot de passe trop simple : choisis-en un plus long ou plus varié.',
  over_request_rate_limit: 'Trop de tentatives. Réessaie dans quelques minutes.',
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Réessaie dans quelques minutes.",
};

export function errorMessage(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e && typeof e.message === 'string') {
    const code = 'code' in e && typeof e.code === 'string' ? e.code : '';
    if (AUTH_ERRORS[code]) return AUTH_ERRORS[code];
    if (e.message === 'Invalid login credentials') return AUTH_ERRORS.invalid_credentials;
    if (e.message.includes('Failed to fetch')) return 'Pas de connexion. Vérifie ton accès à Internet.';
    return e.message;
  }
  return 'Une erreur est survenue.';
}

const shortDateFmt = new Intl.DateTimeFormat('fr-FR', { month: '2-digit', year: 'numeric' });
const longDateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Dernière mise à jour du contenu : « 12/2026 » (cartes) ou « 23 décembre 2026 » (fiche). */
export function updatedLabel(item: Item, long = false): string {
  const date = new Date(item.content_updated_at ?? item.created_at);
  return (long ? longDateFmt : shortDateFmt).format(date);
}

/** Le cadeau est-il modifiable / retirable par moi ? (même règle que la RLS) */
export function canEditItem(item: Item, meId: string): boolean {
  return item.created_by === meId || (item.created_by === null && item.person_id !== meId);
}

/** « Idée de Marie », « Idée de toi » ou « Proposition » (sans auteur). */
export function ideaLabel(item: Item, meId: string, nameOf: (id: string) => string | undefined): string {
  if (item.created_by === null) return 'Proposition';
  if (item.created_by === meId) return 'Idée de toi';
  return `Idée de ${nameOf(item.created_by) ?? 'quelqu’un'}`;
}
