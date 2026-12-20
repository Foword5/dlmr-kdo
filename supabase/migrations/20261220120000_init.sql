-- =============================================================================
-- Migration initiale — App Cadeaux Delamare
-- Référence fonctionnelle : BESOINS.md
--
-- Règle d'or : sur sa propre liste, on ne voit que ce qu'on a soi-même ajouté
-- (pas de réservation, pas d'idée des autres, pas de commentaire).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Schéma privé : fonctions utilitaires utilisées par les policies.
-- Non exposé par l'API (PostgREST), donc non appelable via supabase.rpc.
-- -----------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;


-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------
-- active   : cadeau en cours
-- received : « on me l'a offert » → disparaît pour tout le monde
-- unwanted : « je n'en veux plus » → visible seulement pour celui qui l'avait réservé
create type public.item_status as enum ('active', 'received', 'unwanted');


-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

-- Membre de la famille, avec ou sans compte.
create table public.person (
  id            uuid primary key default gen_random_uuid(),
  display_name  text not null check (length(btrim(display_name)) > 0),
  user_id       uuid unique references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- id de la fiche person de l'utilisateur connecté, NULL si pas encore rattaché.
-- Défini ici car utilisé comme valeur par défaut des colonnes « auteur ».
create function private.my_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.person where user_id = auth.uid();
$$;

-- Cadeau : souhait (created_by = person_id) ou idée (created_by ≠ person_id).
create table public.item (
  id                  uuid primary key default gen_random_uuid(),
  person_id           uuid not null references public.person (id) on delete cascade,
  created_by          uuid not null default private.my_person_id()
                           references public.person (id) on delete cascade,
  title               text not null check (length(btrim(title)) > 0),
  category            text,
  description         text,
  url                 text,
  priority            smallint check (priority between 1 and 3),
  status              public.item_status not null default 'active',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  content_updated_at  timestamptz not null default now(),
  removed_at          timestamptz,
  constraint item_removed_at_matches_status
    check ((status = 'active') = (removed_at is null))
);

create index item_person_id_idx  on public.item (person_id);
create index item_created_by_idx on public.item (created_by);

-- Au plus une réservation par cadeau (item_id = clé primaire).
create table public.reservation (
  item_id          uuid primary key references public.item (id) on delete cascade,
  reserved_by      uuid not null default private.my_person_id()
                        references public.person (id) on delete cascade,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  acknowledged_at  timestamptz not null default now()
);

create index reservation_reserved_by_idx on public.reservation (reserved_by);

-- Commentaires sur un cadeau, invisibles pour le propriétaire de la liste.
create table public.comment (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.item (id) on delete cascade,
  author_id   uuid not null default private.my_person_id()
                   references public.person (id) on delete cascade,
  body        text not null check (length(btrim(body)) > 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index comment_item_id_idx   on public.comment (item_id);
create index comment_author_id_idx on public.comment (author_id);


-- -----------------------------------------------------------------------------
-- Fonctions utilitaires (security definer : lisent sans passer par la RLS,
-- ce qui évite la récursion entre les policies de item et de reservation)
-- -----------------------------------------------------------------------------

-- Propriétaire de la liste à laquelle appartient un cadeau.
create function private.item_owner(p_item_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select person_id from public.item where id = p_item_id;
$$;

-- Le cadeau est-il réservé par l'utilisateur connecté ?
create function private.is_reserved_by_me(p_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reservation
    where item_id = p_item_id
      and reserved_by = private.my_person_id()
  );
$$;

-- Le cadeau est-il réservable par l'utilisateur connecté ? (actif, pas sur sa liste)
create function private.can_reserve(p_item_id uuid)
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
      and person_id <> private.my_person_id()
  );
$$;

-- La personne a-t-elle des cadeaux sur sa liste (quel que soit leur statut) ?
create function private.person_has_items(p_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.item where person_id = p_person_id);
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;


-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------

-- updated_at = now() à chaque UPDATE, sur toutes les tables.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger person_set_updated_at      before update on public.person      for each row execute function private.set_updated_at();
create trigger item_set_updated_at        before update on public.item        for each row execute function private.set_updated_at();
create trigger reservation_set_updated_at before update on public.reservation for each row execute function private.set_updated_at();
create trigger comment_set_updated_at     before update on public.comment     for each row execute function private.set_updated_at();

-- item : content_updated_at (sert à l'alerte « modifié depuis ta réservation »)
-- et removed_at (suit le statut).
create function private.item_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.title, new.category, new.description, new.url, new.priority)
     is distinct from (old.title, old.category, old.description, old.url, old.priority) then
    new.content_updated_at := now();
  end if;

  if new.status is distinct from old.status then
    new.removed_at := case when new.status = 'active' then null else now() end;
  end if;

  return new;
end;
$$;

create trigger item_before_update
  before update on public.item
  for each row execute function private.item_before_update();

-- reservation : tout UPDATE vaut « C'est bon, j'ai vu la modif ».
create function private.reservation_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.acknowledged_at := now();
  return new;
end;
$$;

create trigger reservation_before_update
  before update on public.reservation
  for each row execute function private.reservation_before_update();


-- -----------------------------------------------------------------------------
-- Fonctions appelables par l'appli (supabase.rpc)
-- -----------------------------------------------------------------------------

-- Étape « Qui êtes-vous ? » : se rattacher à une fiche sans compte.
create function public.claim_person(p_person_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  if private.my_person_id() is not null then
    raise exception 'Ce compte est déjà rattaché à une personne';
  end if;

  update public.person
     set user_id = auth.uid()
   where id = p_person_id
     and user_id is null;

  if not found then
    raise exception 'Personne introuvable ou déjà rattachée à un compte';
  end if;
end;
$$;

-- Étape « Qui êtes-vous ? » : « Je ne suis pas dans la liste ».
create function public.create_my_person(p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  if private.my_person_id() is not null then
    raise exception 'Ce compte est déjà rattaché à une personne';
  end if;

  insert into public.person (display_name, user_id)
  values (btrim(p_display_name), auth.uid())
  returning id into v_id;

  return v_id;
end;
$$;

-- Retirer un cadeau qu'on a créé : « on me l'a offert » (received)
-- ou « je n'en veux plus » (unwanted). Jamais de DELETE : le réservant
-- éventuel doit être prévenu (cas unwanted). Ne renvoie rien, pour ne
-- rien révéler au propriétaire.
create function public.remove_item(p_item_id uuid, p_status public.item_status)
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
     and created_by = private.my_person_id()
     and status = 'active';

  if not found then
    raise exception 'Cadeau introuvable';
  end if;
end;
$$;

revoke all on function public.claim_person(uuid)                    from public, anon;
revoke all on function public.create_my_person(text)                from public, anon;
revoke all on function public.remove_item(uuid, public.item_status) from public, anon;
grant execute on function public.claim_person(uuid)                    to authenticated;
grant execute on function public.create_my_person(text)                to authenticated;
grant execute on function public.remove_item(uuid, public.item_status) to authenticated;


-- -----------------------------------------------------------------------------
-- Droits par colonne
-- Les colonnes techniques (statut, dates, auteur, user_id…) ne sont jamais
-- écrites par le client : valeurs par défaut, triggers ou fonctions ci-dessus.
-- -----------------------------------------------------------------------------
revoke all on public.person, public.item, public.reservation, public.comment from anon, authenticated;

grant select                                   on public.person to authenticated;
grant insert (display_name)                    on public.person to authenticated;
grant update (display_name)                    on public.person to authenticated;
grant delete                                   on public.person to authenticated;

grant select                                   on public.item to authenticated;
grant insert (person_id, title, category, description, url, priority)
                                               on public.item to authenticated;
grant update (title, category, description, url, priority)
                                               on public.item to authenticated;

grant select                                   on public.reservation to authenticated;
grant insert (item_id)                         on public.reservation to authenticated;
grant update (acknowledged_at)                 on public.reservation to authenticated;
grant delete                                   on public.reservation to authenticated;

grant select                                   on public.comment to authenticated;
grant insert (item_id, body)                   on public.comment to authenticated;
grant delete                                   on public.comment to authenticated;


-- -----------------------------------------------------------------------------
-- RLS
-- Notation : me = private.my_person_id(), propriétaire = item.person_id.
-- (select …) autour des fonctions : évaluées une fois par requête.
-- Compte non rattaché : me est NULL → toutes les comparaisons échouent →
-- rien n'est visible à part la table person.
-- -----------------------------------------------------------------------------
alter table public.person      enable row level security;
alter table public.item        enable row level security;
alter table public.reservation enable row level security;
alter table public.comment     enable row level security;

-- person ----------------------------------------------------------------------
create policy person_select on public.person
  for select to authenticated
  using (true);

-- Créer une personne sans compte (user_id reste NULL : colonne non accordée).
create policy person_insert on public.person
  for insert to authenticated
  with check ((select private.my_person_id()) is not null and user_id is null);

-- Renommer sa propre fiche ou une fiche sans compte.
create policy person_update on public.person
  for update to authenticated
  using      ((select private.my_person_id()) is not null and (user_id = (select auth.uid()) or user_id is null))
  with check ((select private.my_person_id()) is not null and (user_id = (select auth.uid()) or user_id is null));

-- Supprimer une fiche sans compte et sans cadeau.
create policy person_delete on public.person
  for delete to authenticated
  using (
    (select private.my_person_id()) is not null
    and user_id is null
    and not private.person_has_items(id)
  );

-- item ------------------------------------------------------------------------
create policy item_select on public.item
  for select to authenticated
  using (
    (
      status = 'active'
      and (
        person_id  <> (select private.my_person_id())
        or created_by = (select private.my_person_id())
      )
    )
    or (
      status = 'unwanted'
      and person_id <> (select private.my_person_id())
      and private.is_reserved_by_me(id)
    )
  );

-- Ajouter un souhait (sur sa liste) ou une idée (sur la liste d'un autre).
create policy item_insert on public.item
  for insert to authenticated
  with check (created_by = (select private.my_person_id()));

-- Modifier un cadeau actif qu'on a créé. Le retrait passe par remove_item().
create policy item_update on public.item
  for update to authenticated
  using      (created_by = (select private.my_person_id()) and status = 'active')
  with check (created_by = (select private.my_person_id()) and status = 'active');

-- Pas de policy DELETE : retrait uniquement via remove_item().

-- reservation -----------------------------------------------------------------
create policy reservation_select on public.reservation
  for select to authenticated
  using (private.item_owner(item_id) <> (select private.my_person_id()));

create policy reservation_insert on public.reservation
  for insert to authenticated
  with check (
    reserved_by = (select private.my_person_id())
    and private.can_reserve(item_id)
  );

-- « C'est bon » après une modif : acknowledged_at est remis à now() par trigger.
create policy reservation_update on public.reservation
  for update to authenticated
  using      (reserved_by = (select private.my_person_id()))
  with check (reserved_by = (select private.my_person_id()));

create policy reservation_delete on public.reservation
  for delete to authenticated
  using (reserved_by = (select private.my_person_id()));

-- comment ---------------------------------------------------------------------
create policy comment_select on public.comment
  for select to authenticated
  using (private.item_owner(item_id) <> (select private.my_person_id()));

create policy comment_insert on public.comment
  for insert to authenticated
  with check (
    author_id = (select private.my_person_id())
    and private.item_owner(item_id) <> (select private.my_person_id())
  );

create policy comment_delete on public.comment
  for delete to authenticated
  using (author_id = (select private.my_person_id()));
