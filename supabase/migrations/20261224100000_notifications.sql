-- =============================================================================
-- Notifications push
--
-- 1. person.birthday : date d'anniversaire (jour et mois ; l'année est toujours
--    2000, année bissextile, pour accepter le 29 février). Sert au rappel
--    « mets ta liste à jour » un mois avant. Modifiable comme le nom (policy
--    person_update : sa fiche, ou une fiche sans compte).
-- 2. push_subscription : un abonnement Web Push par appareil. Chacun ne voit et
--    ne gère que les siens. L'envoi se fait dans les Edge Functions (clé admin).
-- =============================================================================

alter table public.person
  add column birthday date
  constraint person_birthday_year check (birthday is null or extract(year from birthday) = 2000);

grant insert (birthday) on public.person to authenticated;
grant update (birthday) on public.person to authenticated;

create table public.push_subscription (
  endpoint    text primary key,
  person_id   uuid not null references public.person (id) on delete cascade,
  p256dh      text not null,
  auth        text not null,
  created_at  timestamptz not null default now()
);
create index push_subscription_person_idx on public.push_subscription (person_id);

alter table public.push_subscription enable row level security;

grant select, delete                       on public.push_subscription to authenticated;
grant select, delete                       on public.push_subscription to service_role;
grant select                               on public.person            to service_role;
grant select                               on public.item              to service_role;
grant select                               on public.reservation       to service_role;

create policy push_subscription_select on public.push_subscription
  for select to authenticated
  using (person_id = (select private.my_person_id()));

-- Enregistrer l'abonnement de cet appareil pour moi. Passe par une fonction :
-- si le même appareil était abonné pour un autre compte (déconnexion sans
-- nettoyage), l'abonnement change de propriétaire au lieu d'échouer.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.my_person_id();
begin
  if v_me is null then
    raise exception 'Aucune fiche rattachée à ce compte';
  end if;
  insert into public.push_subscription (endpoint, person_id, p256dh, auth)
  values (p_endpoint, v_me, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set person_id = excluded.person_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

create policy push_subscription_delete on public.push_subscription
  for delete to authenticated
  using (person_id = (select private.my_person_id()));
