-- =============================================================================
-- Droit de lecture de `person` pour service_role (Edge Function `invite`)
--
-- La fonction `invite` vérifie, avec la clé admin, que l'appelant est rattaché
-- à une fiche. Sur Supabase Cloud, les tables créées par les migrations ne
-- donnent plus de droits par défaut à service_role (en local, si) : sans ce
-- GRANT, la lecture échoue (« permission denied for table person »).
-- service_role ignore la RLS ; on ne lui donne que ce dont la fonction a besoin.
-- (Déjà appliqué à la main sur le Cloud le 23/12/2026 : rejouer ce GRANT est sans effet.)
-- =============================================================================

grant select on public.person to service_role;
