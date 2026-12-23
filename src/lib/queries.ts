import { supabase } from './supabase';

// Toutes les lectures de l'appli, au même endroit : l'écran et le préchargement
// hors connexion (offlineData.ts) doivent produire exactement les mêmes requêtes,
// pour que la copie gardée par le service worker serve aux écrans.

export const peopleQuery = () =>
  supabase.from('person').select('id, display_name, avatar, color, user_id, birthday').order('display_name');

/** Cadeaux visibles sur la liste d'une personne (la RLS fait le tri). */
export const listQuery = (personId: string) =>
  supabase.from('item').select('*, reservation(*), comment(count)').eq('person_id', personId);

export const itemQuery = (itemId: string) =>
  supabase.from('item').select('*, reservation(*)').eq('id', itemId).maybeSingle();

export const commentsQuery = (itemId: string) =>
  supabase.from('comment').select('*').eq('item_id', itemId).order('created_at');

export const myReservationsQuery = (meId: string) =>
  supabase.from('reservation').select('*, item(*)').eq('reserved_by', meId);

/** Cadeaux restants / totaux par personne (page « Les autres »). */
export const activeItemsQuery = () =>
  supabase.from('item').select('person_id, reservation(item_id)').eq('status', 'active');
