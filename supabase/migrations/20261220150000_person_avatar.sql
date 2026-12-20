-- =============================================================================
-- Image de la personne (avatar)
-- Pas d'upload : choix parmi les images livrées avec l'appli (public/avatars/).
-- On ne stocke que le nom du fichier ; NULL = l'appli affiche les initiales.
-- =============================================================================

alter table public.person
  add column avatar text
    constraint person_avatar_format
      check (avatar ~ '^[a-z0-9_-]+\.(png|jpg|webp|svg)$');

-- Modifiable comme display_name : la policy person_update (sa fiche, ou une
-- fiche sans compte) s'applique déjà à toute la ligne.
grant insert (avatar) on public.person to authenticated;
grant update (avatar) on public.person to authenticated;
