-- =============================================================================
-- 1. Couleur de la liste (person.color)
--    Choisie par la personne (ou par n'importe qui pour une fiche sans compte,
--    comme le nom et l'image) ; utilisée quand on consulte sa liste et pour
--    « Réservé par … ». NULL = couleur de l'appli (prune).
-- 2. Cadeau caché (item.hidden)
--    Son auteur le masque sans le supprimer : il disparaît pour les autres
--    (garanti par la RLS), sauf pour celui qui l'avait déjà réservé.
-- =============================================================================

alter table public.person
  add column color text
    constraint person_color_value
      check (color in ('prune', 'grape', 'pink', 'red', 'orange', 'green', 'teal', 'cyan', 'blue', 'indigo'));

-- Même règle que display_name / avatar : la policy person_update s'applique déjà.
grant insert (color) on public.person to authenticated;
grant update (color) on public.person to authenticated;

alter table public.item
  add column hidden boolean not null default false;

-- Modifiable par l'auteur du cadeau (policy item_update existante).
-- Le trigger item_before_update ne regarde pas cette colonne : cacher/afficher
-- ne déclenche pas l'alerte « modifié depuis ta réservation ».
grant insert (hidden) on public.item to authenticated;
grant update (hidden) on public.item to authenticated;

-- Lecture : un cadeau caché n'est visible que par son auteur et par celui qui
-- l'a réservé.
drop policy item_select on public.item;
create policy item_select on public.item
  for select to authenticated
  using (
    (
      status = 'active'
      and (
        person_id  <> (select private.my_person_id())
        or created_by = (select private.my_person_id())
      )
      and (
        not hidden
        or created_by = (select private.my_person_id())
        or private.is_reserved_by_me(id)
      )
    )
    or (
      status = 'unwanted'
      and person_id <> (select private.my_person_id())
      and private.is_reserved_by_me(id)
    )
  );

-- Un cadeau caché ne peut pas être réservé.
create or replace function private.can_reserve(p_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.item
    where id = p_item_id
      and status = 'active'
      and not hidden
      and person_id <> private.my_person_id()
  );
$$;
