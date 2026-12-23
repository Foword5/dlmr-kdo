-- =============================================================================
-- Propositions anonymes : cadeau sans auteur (item.created_by NULL)
--
-- Sert aux idées importées (ex. tableur de Noël) dont on ne veut pas
-- attribuer l'auteur ; l'appli affiche « Proposition » au lieu de « Idée de … ».
-- L'appli, elle, crée toujours ses cadeaux avec un auteur (valeur par défaut
-- my_person_id(), colonne non modifiable par le client).
--
-- Règles :
-- - Visibilité : inchangée. Le propriétaire de la liste ne la voit pas
--   (person_id <> me requis puisque created_by n'est pas « me »).
-- - Modifier / retirer : tout membre SAUF le propriétaire de la liste
--   (comme si tout le monde en était l'auteur).
-- - Cacher : impossible (sinon elle disparaîtrait pour tout le monde sans que
--   personne puisse la réafficher) ; « hidden » est ignoré pour elles.
-- =============================================================================

alter table public.item alter column created_by drop not null;

-- Lecture : identique à 20261223120000, sauf qu'une proposition anonyme
-- n'est jamais considérée comme cachée.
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
        or created_by is null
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

-- Modifier : son propre cadeau, ou une proposition anonyme sur la liste d'un autre.
drop policy item_update on public.item;
create policy item_update on public.item
  for update to authenticated
  using (
    status = 'active'
    and (
      created_by = (select private.my_person_id())
      or (created_by is null and person_id <> (select private.my_person_id()))
    )
  )
  with check (
    status = 'active'
    and (
      created_by = (select private.my_person_id())
      or (created_by is null and person_id <> (select private.my_person_id()) and not hidden)
    )
  );

-- Un cadeau anonyme caché (impossible désormais) resterait réservable : on
-- aligne can_reserve sur la lecture.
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
      and (not hidden or created_by is null)
      and person_id <> private.my_person_id()
  );
$$;

-- Retirer : mêmes droits que modifier.
create or replace function public.remove_item(p_item_id uuid, p_status public.item_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('received', 'unwanted') then
    raise exception 'Statut de retrait invalide';
  end if;

  update public.item
     set status = p_status
   where id = p_item_id
     and status = 'active'
     and (
       created_by = private.my_person_id()
       or (created_by is null and person_id <> private.my_person_id())
     );

  if not found then
    raise exception 'Cadeau introuvable';
  end if;
end;
$$;
