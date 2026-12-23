import type { ListColor } from '../theme';

export type ItemStatus = 'active' | 'received' | 'unwanted';
export type Priority = 1 | 2 | 3;

export interface Person {
  id: string;
  display_name: string;
  avatar: string | null;
  /** Couleur de la liste (clé de LIST_COLORS) ; null = prune. */
  color: ListColor | null;
  user_id: string | null;
  /** Anniversaire, année toujours 2000 (AAAA-MM-JJ) ; null = non renseigné. */
  birthday: string | null;
}

export interface Item {
  id: string;
  person_id: string;
  /** Auteur ; NULL = proposition anonyme (ex. idée importée). */
  created_by: string | null;
  title: string;
  category: string | null;
  description: string | null;
  url: string | null;
  priority: Priority | null;
  status: ItemStatus;
  /** Caché par son auteur : invisible pour les autres (sauf celui qui l'a réservé). */
  hidden: boolean;
  created_at: string;
  content_updated_at: string;
  removed_at: string | null;
}

export interface Reservation {
  item_id: string;
  reserved_by: string;
  created_at: string;
  acknowledged_at: string;
}

export interface GiftComment {
  id: string;
  item_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

/** Cadeau tel que vu sur la liste de quelqu'un d'autre. */
export interface ItemWithReservation extends Item {
  reservation: Reservation | null;
}
