-- =============================================================================
-- Données de test — Supabase LOCAL uniquement (supabase db reset).
-- Jamais exécuté sur le projet Supabase Cloud.
-- Comptes : marie@local.test / paul@local.test / lea@local.test, mot de passe : cadeaux-local
-- Léa n'est rattachée à aucune fiche → teste l'écran « Qui es-tu ? ».
-- =============================================================================

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
       extensions.crypt('cadeaux-local', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'marie@local.test'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'paul@local.test'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'lea@local.test')
) as u(id, email);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users;

insert into public.person (id, display_name, user_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Marie', '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Paul',  '22222222-2222-2222-2222-222222222222'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Mamie', null),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Léa',   null);

insert into public.item (person_id, created_by, title, category, description, url, priority) values
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000002', 'Un livre de cuisine italienne', 'Livres', 'Plutôt végétarien', null, 1),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000002', 'Une écharpe', 'Vêtements', 'Bleu marine, pas de laine (ça gratte)', null, 2),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Des places de concert', null, 'Idée de Marie : il en parle tout le temps', null, null),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Un pull en laine', 'Vêtements', 'Taille M', 'https://example.com/pull', 2),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'Un album photo de la famille', null, null, null, null);
