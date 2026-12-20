import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { errorMessage } from './gift';
import type { ItemWithReservation } from './types';

export interface ListItem extends ItemWithReservation {
  comment: { count: number }[];
}

/**
 * Cadeaux visibles sur la liste d'une personne. La RLS fait le tri :
 * sur sa propre liste, on ne reçoit que ses souhaits, sans réservation ni commentaire.
 */
export function useList(personId: string | undefined) {
  const [items, setItems] = useState<ListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!personId) return;
    const { data, error } = await supabase
      .from('item')
      .select('*, reservation(*), comment(count)')
      .eq('person_id', personId);
    setError(error ? errorMessage(error) : null);
    setItems((data ?? []) as ListItem[]);
    setLoading(false);
  }, [personId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const categories = [...new Set(items.map((i) => i.category?.trim()).filter((c): c is string => !!c))].sort(
    (a, b) => a.localeCompare(b, 'fr'),
  );

  return { items, loading, error, refresh, categories };
}
