import { useState } from 'react';

export type ListSort = 'categorie' | 'envie';

const KEY = 'kdo.listSort';

/** Tri des listes des autres, mémorisé sur l'appareil. */
export function useListSort(): [ListSort, (s: ListSort) => void] {
  const [sort, setSort] = useState<ListSort>(() =>
    localStorage.getItem(KEY) === 'envie' ? 'envie' : 'categorie',
  );
  const update = (s: ListSort) => {
    localStorage.setItem(KEY, s);
    setSort(s);
  };
  return [sort, update];
}
