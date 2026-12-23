-- =============================================================================
-- Suppressions simplifiées
--
-- 1. Idée (cadeau ajouté sur la liste de quelqu'un d'autre, y compris une
--    proposition anonyme) : vraie suppression, sans demander pourquoi.
--    Autorisée à son auteur, ou à tout membre sauf le propriétaire de la liste
--    pour une proposition anonyme (mêmes droits que la modification).
--    Les souhaits (ajoutés par le propriétaire) gardent le retrait via
--    remove_item() : leur propriétaire ne voit pas les réservations, une
--    suppression ferait disparaître une réservation sans prévenir personne.
--    Réservation et commentaires de l'idée partent avec elle (on delete cascade).
-- 2. Liste sans compte : supprimable même si elle contient des cadeaux
--    (cadeaux, réservations et commentaires partent avec elle).
--    Une fiche rattachée à un compte ne se supprime toujours pas.
-- =============================================================================

grant delete on public.item to authenticated;

create policy item_delete on public.item
  for delete to authenticated
  using (
    created_by is distinct from person_id
    and (
      created_by = (select private.my_person_id())
      or (created_by is null and person_id <> (select private.my_person_id()))
    )
  );

drop policy person_delete on public.person;
create policy person_delete on public.person
  for delete to authenticated
  using (
    (select private.my_person_id()) is not null
    and user_id is null
  );
