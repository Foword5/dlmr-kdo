export type ItemStatus = 'active' | 'received' | 'unwanted';
export type Priority = 1 | 2 | 3;

export interface Person {
  id: string;
  display_name: string;
  avatar: string | null;
  user_id: string | null;
}

export interface Item {
  id: string;
  person_id: string;
  created_by: string;
  title: string;
  category: string | null;
  description: string | null;
  url: string | null;
  priority: Priority | null;
  status: ItemStatus;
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
